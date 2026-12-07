// FROZEN CONTRACT (Day 1) — owners: Shrish (producer) & Alok (consumer).
import { AdapterType, QUEUE_NAME } from './constants.js';

export { QUEUE_NAME };

/** BullMQ job name used for every test run. */
export const JOB_NAME = 'execute-run';

/**
 * @typedef {Object} JobPayload  The JSON message pushed to Redis.
 * @property {string} runId       TestRun _id (also used as BullMQ jobId)
 * @property {string} projectId
 * @property {string} targetUrl   Already SSRF-checked by the API
 * @property {'PLAYWRIGHT'|'TRIVY'|'SEMGREP'|'ZAP'|'K6'} adapterType
 * @property {Object} config
 * @property {number} version     Payload schema version
 */

export const JOB_PAYLOAD_VERSION = 1;

/**
 * Build and validate a job payload. Throws on invalid input so a bad job
 * never reaches the queue.
 * @returns {JobPayload}
 */
export function createJobPayload({ runId, projectId, targetUrl, adapterType, config = {} }) {
  const missing = [];
  if (!runId) missing.push('runId');
  if (!projectId) missing.push('projectId');
  if (!targetUrl) missing.push('targetUrl');
  if (missing.length) throw new TypeError(`createJobPayload: missing ${missing.join(', ')}`);
  if (!Object.values(AdapterType).includes(adapterType)) {
    throw new TypeError(`createJobPayload: unknown adapterType "${adapterType}"`);
  }
  return {
    runId: String(runId),
    projectId: String(projectId),
    targetUrl: String(targetUrl),
    adapterType,
    config: config && typeof config === 'object' ? { ...config } : {},
    version: JOB_PAYLOAD_VERSION,
  };
}

/** Consumer-side guard (Alok): throws if a job's data is not a valid payload. */
export function parseJobPayload(data) {
  if (!data || data.version !== JOB_PAYLOAD_VERSION) {
    throw new TypeError(`parseJobPayload: unsupported payload version ${data?.version}`);
  }
  return createJobPayload(data);
}

/**
 * Recommended BullMQ job options. jobId = runId means a retried API request
 * can never create a second job for the same run.
 */
export function defaultJobOptions(runId) {
  return {
    jobId: String(runId),
    attempts: 3,
    backoff: { type: 'exponential', delay: 2000 }, // 2s, 4s, 8s
    removeOnComplete: 1000,
    removeOnFail: 5000,
  };
}
