import IORedis from 'ioredis';
import dotenv from 'dotenv';

dotenv.config();

const redisUrl = process.env.REDIS_URL;
if (!redisUrl) {
  throw new Error('REDIS_URL is missing in .env');
}

// BullMQ requires maxRetriesPerRequest to be null
export const redisConnection = new IORedis(redisUrl, {
  maxRetriesPerRequest: null,
});

redisConnection.on('connect', () => {
  console.log('[Redis] Connected successfully!');
});

redisConnection.on('error', (err) => {
  console.error('[Redis] Connection error:', err.message);
});