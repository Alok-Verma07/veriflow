import { Queue } from 'bullmq';
import { TestRun } from '../models/TestRun.model.js';
import { RunStatus } from '../../../../packages/shared/src/constants.js';
import { redisConnection } from './redis.js';

const SWEEP_INTERVAL_MS = 15000;
const STALE_THRESHOLD_MS = 30000;
const MAX_ATTEMPTS = 3;
import { QUEUE_NAME } from '@ao/shared';
export { QUEUE_NAME };

const recoveryQueue = new Queue(QUEUE_NAME, { connection: redisConnection });

recoveryQueue.on('error', (err) => {
  if (err.code === 'ECONNRESET') return;
  console.error('[StaleSweeper Queue] Error:', err.message);
});

export async function sweepStaleRuns() {
  const cutoff = new Date(Date.now() - STALE_THRESHOLD_MS);

  const staleRuns = await TestRun.find({
    status: RunStatus.RUNNING,
    heartbeatAt: { $lt: cutoff },
  }).lean();

  for (const run of staleRuns) {
    if (run.attemptCount >= MAX_ATTEMPTS) {
      await TestRun.updateOne(
        { _id: run._id, attemptToken: run.attemptToken, status: RunStatus.RUNNING },
        {
          $set: {
            status: RunStatus.FAILED,
            errorMessage: `Worker crashed/stalled after ${MAX_ATTEMPTS} attempts.`,
            attemptToken: null,
            completedAt: new Date(),
          },
        }
      );
      console.warn(`[StaleSweeper] Run ${run._id} exceeded max attempts and was marked FAILED.`);
      continue;
    }

    // Atomically fence off old worker and reset to QUEUED
    const recovered = await TestRun.findOneAndUpdate(
      { _id: run._id, attemptToken: run.attemptToken, status: RunStatus.RUNNING },
      {
        $set: {
          status: RunStatus.QUEUED,
          attemptToken: null,
          workerId: null,
          heartbeatAt: null,
          errorMessage: 'Recovered from stale/crashed worker',
        },
      },
      { new: true }
    );

    if (recovered) {
      await recoveryQueue.add(
        'execute-test-run',
        {
          runId: recovered._id.toString(),
          projectId: recovered.projectId,
          targetUrl: recovered.targetUrl,
          adapterType: recovered.adapterType,
          config: recovered.config,
        },
        {
          attempts: 3,
          backoff: { type: 'exponential', delay: 2000 },
        }
      );
      console.log(
        `[StaleSweeper] Re-enqueued stale run ${recovered._id} (attempt ${recovered.attemptCount}/${MAX_ATTEMPTS}).`
      );
    }
  }
}

export function startStaleSweeper() {
  const timer = setInterval(() => {
    sweepStaleRuns().catch((err) => {
      console.error('[StaleSweeper] Sweep cycle failed:', err.message);
    });
  }, SWEEP_INTERVAL_MS);

  return () => clearInterval(timer);
}