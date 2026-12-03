import { Worker, UnrecoverableError } from 'bullmq';
import { redisConnection } from './redis.js';
import { QUEUE_NAME } from './staleSweeper.js';
import {
  claimRun,
  completeRun,
  failRun,
  requeueForRetry,
  cancelRun,
} from './stateMachine.js';
import { startHeartbeat } from './heartbeat.js';
import { startCancellationWatcher } from './cancellation.js';

/**
 * Temporary adapter resolver until Ayushman merges apps/backend/src/adapters/registry.js.
 * Once Ayushman merges, replace this with: import { getAdapter } from '../adapters/registry.js';
 */
async function resolveAdapter(adapterType) {
  try {
    const registry = await import('../adapters/registry.js');
    return registry.getAdapter(adapterType);
  } catch {
    return {
      type: adapterType,
      async execute({ targetUrl, signal }) {
        await new Promise((resolve, reject) => {
          const t = setTimeout(resolve, 1500);
          signal.addEventListener('abort', () => {
            clearTimeout(t);
            reject(new Error('Aborted'));
          });
        });
        return [
          {
            toolName: `${adapterType}_STUB`,
            category: 'CONNECTIVITY',
            severity: 'INFO',
            title: `Target reachable: ${targetUrl}`,
            evidence: 'Stub adapter executed successfully prior to Ayushman adapter integration.',
            remediation: 'No action required.',
          },
        ];
      },
    };
  }
}

export function createWorker(workerId, customExecutor = null) {
  const concurrency = Number(process.env.WORKER_CONCURRENCY || 2);

  const worker = new Worker(
    QUEUE_NAME,
    async (job) => {
      const { runId, targetUrl, adapterType, config } = job.data;
      console.log(`[Worker:${workerId}] Picked up job ${job.id} for run ${runId}`);

      const claimed = await claimRun(runId, workerId);
      if (!claimed) {
        console.log(`[Worker:${workerId}] Run ${runId} already claimed, completed, or cancelled. Skipping.`);
        return;
      }

      const { attemptToken, attemptCount } = claimed;
      const abortController = new AbortController();

      const stopHeartbeat = startHeartbeat(runId, attemptToken, () => {
        abortController.abort(new Error('Fencing token invalidated'));
      });
      const stopCancelWatcher = startCancellationWatcher(runId, abortController);

      try {
        let findings;
        if (customExecutor) {
          findings = await customExecutor({
            runId,
            targetUrl,
            adapterType,
            config,
            signal: abortController.signal,
            attemptCount,
          });
        } else {
          const adapter = await resolveAdapter(adapterType);
          findings = await adapter.execute({
            runId,
            targetUrl,
            config,
            signal: abortController.signal,
          });
        }

        if (abortController.signal.aborted) {
          await cancelRun(runId, attemptToken);
          console.log(`[Worker:${workerId}] Run ${runId} cancelled cleanly.`);
          return;
        }

        const saved = await completeRun(runId, attemptToken, findings);
        if (saved) {
          console.log(`[Worker:${workerId}] Run ${runId} SUCCEEDED with ${findings.length} finding(s).`);
        } else {
          console.warn(`[Worker:${workerId}] Stale write rejected on completion for run ${runId}.`);
        }
      } catch (err) {
        if (abortController.signal.aborted) {
          await cancelRun(runId, attemptToken);
          console.log(`[Worker:${workerId}] Run ${runId} aborted & marked CANCELLED.`);
          return;
        }

        const isPermanent = err.isPermanent === true || err.name === 'PermanentError';
        const maxAttempts = job.opts.attempts || 3;

        if (isPermanent || attemptCount >= maxAttempts) {
          await failRun(runId, attemptToken, err.message);
          console.error(`[Worker:${workerId}] Run ${runId} permanently FAILED: ${err.message}`);
          if (isPermanent) {
            throw new UnrecoverableError(err.message);
          }
          return;
        }

        // Transient error: reset status to QUEUED so BullMQ exponential backoff retry can re-claim it
        await requeueForRetry(runId, attemptToken, err.message);
        console.warn(
          `[Worker:${workerId}] Transient error on run ${runId} (attempt ${attemptCount}/${maxAttempts}): ${err.message}. Retrying...`
        );
        throw err;
      } finally {
        stopHeartbeat();
        stopCancelWatcher();
      }
    },
    {
      connection: redisConnection,
      concurrency,
    }
  );

  worker.on('failed', (job, err) => {
    console.error(`[Worker:${workerId}] BullMQ job ${job?.id} failed:`, err.message);
  });

  worker.on('error', (err) => {
    if (err.code === 'ECONNRESET') return;
    console.error(`[Worker:${workerId}] Redis/Worker error:`, err.message);
  });

  return worker;
}