import { Role } from '@ao/shared';
import { loadConfig } from '../../src/api/config.js';
import { createApp } from '../../src/api/app.js';
import { createMemoryProducer } from '../../src/api/queue.producer.js';
import { signToken } from '../../src/middleware/auth.middleware.js';

export const config = loadConfig({ NODE_ENV: 'test', JWT_SECRET: 'test-secret', CORS_ORIGIN: 'http://localhost:5173' });

export function makeApp() {
  const producer = createMemoryProducer();
  return { app: createApp({ config, producer }), producer };
}

export const FAKE_ID = '64b7f0f0f0f0f0f0f0f0f0f0';

export function tokenFor(role = Role.ADMIN, id = FAKE_ID) {
  return signToken({ id, email: `${role.toLowerCase()}@test.local`, role }, { secret: config.jwtSecret, expiresIn: '1h' });
}

export const bearer = (token) => ({ Authorization: `Bearer ${token}` });

/** Starts a throwaway MongoDB: MONGO_URI_TEST if set, else mongodb-memory-server. Returns null if neither works. */
export async function startTestMongo() {
  if (process.env.MONGO_URI_TEST) return { uri: process.env.MONGO_URI_TEST, stop: async () => {} };
  try {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const server = await MongoMemoryServer.create();
    return { uri: server.getUri(), stop: () => server.stop() };
  } catch (err) {
    console.warn(`[tests] MongoDB unavailable, skipping DB tests: ${err.message.split('\n')[0]}`);
    return null;
  }
}
