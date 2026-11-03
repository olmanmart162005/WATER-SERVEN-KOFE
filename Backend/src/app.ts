import Fastify, { type FastifyInstance } from 'fastify';
import type { AppConfig } from './config/env.js';
import { healthRoutes } from './routes/health.js';

export type { AppConfig } from './config/env.js';

export async function buildApp(config: AppConfig): Promise<FastifyInstance> {
  const app = Fastify({
    logger: config.nodeEnv !== 'test',
    bodyLimit: config.bodyLimit,
  });

  await app.register(healthRoutes);

  return app;
}
