import { TestRun } from '../models/TestRun.model.js';

const CANCEL_POLL_INTERVAL_MS = 2000;

export function startCancellationWatcher(runId, abortController) {
  const timer = setInterval(async () => {
    try {
      const run = await TestRun.findById(runId).select('cancelRequested status').lean();
      if (!run || run.cancelRequested || run.status === 'CANCELLED') {
        console.log(`[Cancellation] Cancel signal detected for run ${runId}. Aborting...`);
        clearInterval(timer);
        abortController.abort(new Error('Run cancelled by user'));
      }
    } catch (err) {
      console.error(`[Cancellation] Poll error for run ${runId}:`, err.message);
    }
  }, CANCEL_POLL_INTERVAL_MS);

  return () => clearInterval(timer);
}