import { Queue } from 'bullmq';
import { Redis } from 'ioredis';
import { JOB_NAME, QUEUE_NAME, createJobPayload, defaultJobOptions } from '@ao/shared';

const toPayload = (run) =>
  createJobPayload({
    runId: run._id ?? run.id,
    projectId: run.projectId,
    targetUrl: run.targetUrl,
    adapterType: run.adapterType,
    config: run.config,
  });

/** Real producer backed by BullMQ + Redis (local Redis or Upstash `rediss://`). */
export function createQueueProducer({ redisUrl }) {
  const connection = new Redis(redisUrl, { maxRetriesPerRequest: null, enableReadyCheck: false });
  const queue = new Queue(QUEUE_NAME, { connection });

  return {
    /** Safe to call twice for the same run: jobId = runId dedupes in Redis. */
    async enqueueRun(run) {
      const payload = toPayload(run);
      await queue.add(JOB_NAME, payload, defaultJobOptions(payload.runId));
    },
    /** Removes a job that has not started yet. Returns true if removed. */
    async removeRun(runId) {
      const job = await queue.getJob(String(runId));
      if (!job) return false;
      try {
        await job.remove();
        return true;
      } catch {
        return false; // locked by a worker: already running
      }
    },
    async close() {
      await queue.close();
      await connection.quit().catch(() => {});
    },
  };
}

/** In-memory producer for tests and for running the API without Redis. */
export function createMemoryProducer() {
  const jobs = new Map();
  return {
    jobs,
    async enqueueRun(run) {
      const payload = toPayload(run);
      if (!jobs.has(payload.runId)) jobs.set(payload.runId, payload);
    },
    async removeRun(runId) {
      return jobs.delete(String(runId));
    },
    async close() {},
  };
}
