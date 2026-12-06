import crypto from 'crypto';
import { TestRun } from '../models/TestRun.model.js';
import { ErrorCode, RunStatus } from '../../../../packages/shared/src/constants.js';

/**
 * Atomically claims a QUEUED run, generates a fresh UUID fencing token,
 * and increments attemptCount. Returns the claimed document or null if already claimed/cancelled.
 */
export async function claimRun(runId, workerId) {
  const attemptToken = crypto.randomUUID();
  const now = new Date();

  const claimed = await TestRun.findOneAndUpdate(
    {
      _id: runId,
      status: RunStatus.QUEUED,
      cancelRequested: { $ne: true },
    },
    {
      $set: {
        status: RunStatus.RUNNING,
        attemptToken,
        workerId,
        heartbeatAt: now,
        startedAt: now,
      },
      $inc: { attemptCount: 1 },
    },
    { new: true }
  );

  return claimed;
}

/**
 * Updates heartbeatAt only if the worker still holds the valid attemptToken.
 */
export async function updateFencedHeartbeat(runId, attemptToken) {
  const res = await TestRun.updateOne(
    {
      _id: runId,
      attemptToken,
      status: RunStatus.RUNNING,
    },
    {
      $set: { heartbeatAt: new Date() },
    }
  );
  return res.modifiedCount > 0;
}

/**
 * Transitions a run to SUCCEEDED with findings, strictly guarded by attemptToken.
 */
export async function completeRun(runId, attemptToken, findings) {
  const updated = await TestRun.findOneAndUpdate(
    {
      _id: runId,
      attemptToken,
      status: RunStatus.RUNNING,
    },
    {
      $set: {
        status: RunStatus.SUCCEEDED,
        findings,
        attemptToken: null,
        finishedAt: new Date(),
      },
    },
    { new: true }
  );
  return updated;
}

/**
 * Transitions a run to FAILED (permanent failure or max attempts reached), guarded by attemptToken.
 */
export async function failRun(runId, attemptToken, errorMessage) {
  const updated = await TestRun.findOneAndUpdate(
    {
      _id: runId,
      attemptToken,
      status: RunStatus.RUNNING,
    },
    {
      $set: {
        status: RunStatus.FAILED,
        error: errorMessage ? { code: ErrorCode.PERMANENT_ERROR, message: String(errorMessage) } : null,
        attemptToken: null,
        finishedAt: new Date(),
      },
    },
    { new: true }
  );
  return updated;
}

/**
 * Re-queues a run for retry after a transient failure, clearing attemptToken.
 */
export async function requeueForRetry(runId, attemptToken, errorMessage) {
  const updated = await TestRun.findOneAndUpdate(
    {
      _id: runId,
      attemptToken,
      status: RunStatus.RUNNING,
    },
    {
      $set: {
        status: RunStatus.QUEUED,
        error: errorMessage ? { code: ErrorCode.TRANSIENT_ERROR, message: String(errorMessage) } : null,
        attemptToken: null,
        workerId: null,
        heartbeatAt: null,
      },
    },
    { new: true }
  );
  return updated;
}

/**
 * Transitions a run to CANCELLED when cooperative cancellation aborts execution.
 */
export async function cancelRun(runId, attemptToken) {
  const updated = await TestRun.findOneAndUpdate(
    {
      _id: runId,
      attemptToken,
      status: RunStatus.RUNNING,
    },
    {
      $set: {
        status: RunStatus.CANCELLED,
        attemptToken: null,
        finishedAt: new Date(),
      },
    },
    { new: true }
  );
  return updated;
}