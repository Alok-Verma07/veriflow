import { updateFencedHeartbeat } from './stateMachine.js';

const HEARTBEAT_INTERVAL_MS = 5000;

export function startHeartbeat(runId, attemptToken, onTokenLost) {
  const timer = setInterval(async () => {
    try {
      const stillValid = await updateFencedHeartbeat(runId, attemptToken);
      if (!stillValid) {
        console.warn(`[Heartbeat] Fencing token lost for run ${runId}. Aborting local work.`);
        clearInterval(timer);
        if (onTokenLost) onTokenLost();
      }
    } catch (err) {
      console.error(`[Heartbeat] Error updating run ${runId}:`, err.message);
    }
  }, HEARTBEAT_INTERVAL_MS);

  return () => clearInterval(timer);
}