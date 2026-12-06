import mongoose from 'mongoose';
import { loadConfig } from './api/config.js';
import { createApp } from './api/app.js';
import { createMemoryProducer, createQueueProducer } from './api/queue.producer.js';

const config = loadConfig();

async function main() {
  await mongoose.connect(config.mongoUri);
  await mongoose.syncIndexes(); // unique (projectId, idempotencyKey) etc.
  console.log('[api] MongoDB connected');

  const producer = process.env.QUEUE_MODE === 'memory' ? createMemoryProducer() : createQueueProducer({ redisUrl: config.redisUrl });
  const app = createApp({ config, producer });
  const server = app.listen(config.port, () => {
    console.log(`[api] listening on http://localhost:${config.port}  (docs: /api/docs)`);
  });

  const shutdown = async (signal) => {
    console.log(`[api] ${signal} received, shutting down`);
    server.close();
    await Promise.allSettled([producer.close(), mongoose.disconnect()]);
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('[api] failed to start', err);
  process.exit(1);
});
