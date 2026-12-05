// Central, environment-driven configuration (works with local Docker or Atlas/Upstash).
const toInt = (v, d) => (Number.isFinite(Number.parseInt(v, 10)) ? Number.parseInt(v, 10) : d);

export function loadConfig(env = process.env) {
  const nodeEnv = env.NODE_ENV ?? 'development';
  const jwtSecret = env.JWT_SECRET ?? (nodeEnv === 'production' ? undefined : 'dev-only-insecure-secret-change-me');
  if (!jwtSecret) throw new Error('JWT_SECRET must be set in production');

  return Object.freeze({
    nodeEnv,
    port: toInt(env.PORT, 4000),
    mongoUri: env.MONGO_URI ?? 'mongodb://localhost:27017/assurance',
    redisUrl: env.REDIS_URL ?? 'redis://localhost:6379',
    jwtSecret,
    jwtExpiresIn: env.JWT_EXPIRES_IN ?? '8h',
    corsOrigin: env.CORS_ORIGIN ?? 'http://localhost:5173',
    // When false, only an Admin can create accounts after the first (bootstrap) Admin.
    allowPublicRegistration: (env.ALLOW_PUBLIC_REGISTRATION ?? 'true') === 'true',
  });
}
