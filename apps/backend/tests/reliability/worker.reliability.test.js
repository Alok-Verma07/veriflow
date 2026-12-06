import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { Queue } from 'bullmq';
import mongoose from 'mongoose';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { connectDB } from '../../src/models/db.js';
import { TestRun } from '../../src/models/TestRun.model.js';
import { RunStatus, AdapterType } from '../../../../packages/shared/src/constants.js';
import { redisConnection } from '../../src/worker/redis.js';
import {
  claimRun,
  completeRun,
  updateFencedHeartbeat,
} from '../../src/worker/stateMachine.js';
import { sweepStaleRuns, QUEUE_NAME } from '../../src/worker/staleSweeper.js';
import { createWorker } from '../../src/worker/consumer.js';

dotenv.config();
const TEST_PROJECT_ID = new mongoose.Types.ObjectId();

describe('Veriflow Distributed Worker Reliability Proof Suite', () => {
  let testQueue;

  beforeAll(async () => {
    await connectDB();
    testQueue = new Queue(QUEUE_NAME, { connection: redisConnection });
  });

  beforeEach(async () => {
    await TestRun.deleteMany({ projectId: TEST_PROJECT_ID });
    await testQueue.drain(true);
  });

  afterAll(async () => {
    await TestRun.deleteMany({ projectId: TEST_PROJECT_ID });
    await testQueue.close();
    await redisConnection.quit();
    await mongoose.disconnect();
  });

  it('1. Transient Failure Retry: retries transient network error and succeeds on next attempt', async () => {
    const run = await TestRun.create({
      projectId: TEST_PROJECT_ID, targetId: new mongoose.Types.ObjectId(), createdBy: new mongoose.Types.ObjectId(), idempotencyKey: crypto.randomUUID(),
      targetUrl: 'https://example.com',
      adapterType: AdapterType.PLAYWRIGHT,
    });

    let calls = 0;
    const worker = createWorker('test-retry-worker', async () => {
      calls += 1;
      if (calls === 1) {
        throw new Error('ECONNRESET transient network hiccup');
      }
      return [
        {
          toolName: 'PLAYWRIGHT',
          category: 'FUNCTIONAL',
          severity: 'INFO',
          title: 'Recovered on retry',
          evidence: 'Succeeded on attempt 2',
          remediation: 'None',
        },
      ];
    });

    await testQueue.add(
      'execute-test-run',
      {
        runId: run._id.toString(),
        projectId: run.projectId,
        targetUrl: run.targetUrl,
        adapterType: run.adapterType,
      },
      {
        attempts: 3,
        backoff: { type: 'fixed', delay: 500 },
      }
    );

    await new Promise((r) => setTimeout(r, 2500));

    const finalDoc = await TestRun.findById(run._id);
    expect(calls).toBe(2);
    expect(finalDoc.attemptCount).toBe(2);
    expect(finalDoc.status).toBe(RunStatus.SUCCEEDED);
    expect(finalDoc.findings).toHaveLength(1);

    await worker.close();
  }, 15000);

  it('2. Cooperative Mid-Run Cancellation: worker aborts execution when cancelRequested is set', async () => {
    const run = await TestRun.create({
      projectId: TEST_PROJECT_ID, targetId: new mongoose.Types.ObjectId(), createdBy: new mongoose.Types.ObjectId(), idempotencyKey: crypto.randomUUID(),
      targetUrl: 'https://example.com',
      adapterType: AdapterType.PLAYWRIGHT,
    });

    let abortedInsideAdapter = false;
    const worker = createWorker('test-cancel-worker', async ({ signal }) => {
      await new Promise((resolve) => {
        const timer = setTimeout(resolve, 10000);
        signal.addEventListener('abort', () => {
          abortedInsideAdapter = true;
          clearTimeout(timer);
          resolve();
        });
      });
      return [];
    });

    await testQueue.add('execute-test-run', {
      runId: run._id.toString(),
      projectId: run.projectId,
      targetUrl: run.targetUrl,
      adapterType: run.adapterType,
    });

    await new Promise((r) => setTimeout(r, 800));
    await TestRun.updateOne({ _id: run._id }, { $set: { cancelRequested: true } });

    await new Promise((r) => setTimeout(r, 2800));

    const finalDoc = await TestRun.findById(run._id);
    expect(abortedInsideAdapter).toBe(true);
    expect(finalDoc.status).toBe(RunStatus.CANCELLED);

    await worker.close();
  }, 15000);

  it('3. Crash Recovery & Stale Worker Fencing: sweeper reclaims stalled job and rejects stale worker late write', async () => {
    const run = await TestRun.create({
      projectId: TEST_PROJECT_ID, targetId: new mongoose.Types.ObjectId(), createdBy: new mongoose.Types.ObjectId(), idempotencyKey: crypto.randomUUID(),
      targetUrl: 'https://example.com',
      adapterType: AdapterType.TRIVY,
    });

    const firstClaim = await claimRun(run._id.toString(), 'worker-crashed');
    const staleToken = firstClaim.attemptToken;

    await TestRun.updateOne(
      { _id: run._id },
      { $set: { heartbeatAt: new Date(Date.now() - 45000) } }
    );

    await sweepStaleRuns();
    const afterSweep = await TestRun.findById(run._id);
    expect(afterSweep.status).toBe(RunStatus.QUEUED);

    const secondClaim = await claimRun(run._id.toString(), 'worker-healthy');
    const freshToken = secondClaim.attemptToken;
    expect(freshToken).not.toBe(staleToken);

    const lateHeartbeat = await updateFencedHeartbeat(run._id.toString(), staleToken);
    const lateComplete = await completeRun(run._id.toString(), staleToken, [
      {
        toolName: 'STALE',
        category: 'TEST',
        severity: 'INFO',
        title: 'Corrupt stale write',
        evidence: 'Must be rejected',
        remediation: 'None',
      },
    ]);

    expect(lateHeartbeat).toBe(false);
    expect(lateComplete).toBeNull();

    const validComplete = await completeRun(run._id.toString(), freshToken, []);
    expect(validComplete.status).toBe(RunStatus.SUCCEEDED);
  });
});
