import os from 'os';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { connectDB } from './models/db.js';
import { redisConnection } from './worker/redis.js';
import { createWorker } from './worker/consumer.js';
import { startStaleSweeper } from './worker/staleSweeper.js';

dotenv.config();

const workerId = `${os.hostname()}-${crypto.randomUUID().slice(0, 8)}`;

async function bootstrap() {
  console.log(`[Boot] Starting Veriflow Distributed Worker (${workerId})...`);

  await connectDB();
  await redisConnection.ping();
  console.log('[Boot] Redis PING -> PONG verified.');

  const worker = createWorker(workerId);
  const stopSweeper = startStaleSweeper();

  console.log(`[Boot] Worker ${workerId} is online and listening for test runs.`);

  const shutdown = async (signal) => {
    console.log(`\n[Shutdown] Received ${signal}. Closing worker gracefully...`);
    stopSweeper();
    await worker.close();
    await redisConnection.quit();
    process.exit(0);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  console.error('[Boot] Fatal startup error:', err);
  process.exit(1);
});