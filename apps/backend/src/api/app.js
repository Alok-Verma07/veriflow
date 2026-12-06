import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { authRoutes } from './auth.routes.js';
import { projectRoutes } from './project.routes.js';
import { runRoutes } from './run.routes.js';
import { mountSwagger } from './swagger.js';
import { errorHandler, notFoundHandler } from '../middleware/error.middleware.js';

/** Builds the Express app. `producer` is injected so tests can use the in-memory queue. */
export function createApp({ config, producer }) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(cors({ origin: config.corsOrigin.split(',').map((s) => s.trim()) }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', mongo: mongoose.connection.readyState === 1 ? 'up' : 'down' });
  });

  mountSwagger(app);
  app.use('/api/auth', authRoutes(config));
  app.use('/api/projects', projectRoutes(config));
  app.use('/api/runs', runRoutes(config, { producer }));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
