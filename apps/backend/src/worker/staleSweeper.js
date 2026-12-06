import { Queue } from 'bullmq';
import { TestRun } from '../models/TestRun.model.js';
import { JOB_NAME, QUEUE_NAME, createJobPayload, defaultJobOptions } from '@ao/shared';
import { ErrorCode, RunStatus } from '../../../../packages/shared/src/constants.js';
import { redisConnection } from './redis.js';

const SWEEP_INTERVAL_MS = 15000;
const STALE_THRESHOLD_MS = 30000;
const MAX_ATTEMPTS = 3;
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
            error: { code: ErrorCode.PERMANENT_ERROR, message: `Worker crashed/stalled after ${MAX_ATTEMPTS} attempts.` },
            attemptToken: null,
            finishedAt: new Date(),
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
          error: { code: ErrorCode.TRANSIENT_ERROR, message: 'Recovered from stale/crashed worker' },
        },
      },
      { new: true }
    );

    if (recovered) {
      const payload = createJobPayload({
        runId: recovered._id,
        projectId: recovered.projectId,
        targetUrl: recovered.targetUrl,
        adapterType: recovered.adapterType,
        config: recovered.config,
      });
      // Same job name and payload shape as the API producer. The jobId gets a suffix because
      // the original job (jobId = runId) may still be kept in Redis, and BullMQ would
      // silently drop a second job with the same id, leaving the run stuck in QUEUED.
      await recoveryQueue.add(JOB_NAME, payload, {
        ...defaultJobOptions(payload.runId),
        jobId: `${payload.runId}-recovery-${recovered.attemptCount}`,
      });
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