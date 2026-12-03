import IORedis from 'ioredis';
import dotenv from 'dotenv';

dotenv.config();

const redisUrl = process.env.REDIS_URL;
if (!redisUrl) {
  throw new Error('REDIS_URL is missing in .env');
}

export const redisOptions = {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
  keepAlive: 10000, // Send TCP keep-alive every 10s so Upstash doesn't drop idle TLS sockets
  tls: redisUrl.startsWith('rediss://') ? {} : undefined,
  retryStrategy(times) {
    return Math.min(times * 200, 3000);
  },
};

export const redisConnection = new IORedis(redisUrl, redisOptions);

redisConnection.on('connect', () => {
  console.log('[Redis] Connected successfully!');
});

redisConnection.on('error', (err) => {
  // Ignore transient Upstash idle socket resets since IORedis auto-reconnects
  if (err.code === 'ECONNRESET') return;
  console.error('[Redis] Connection error:', err.message);
});