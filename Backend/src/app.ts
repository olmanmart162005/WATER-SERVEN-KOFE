import Fastify, { type FastifyInstance } from 'fastify';
import type { AppConfig } from './config/env.js';
import { registerErrorHandling } from './errors/error-handler.js';
import { healthRoutes } from './routes/health.js';

export type { AppConfig } from './config/env.js';

export async function buildApp(config: AppConfig): Promise<FastifyInstance> {
  const app = Fastify({
    logger: config.nodeEnv !== 'test',
    bodyLimit: config.bodyLimit,
  });

  // La API solo habla JSON: cualquier otro Content-Type responde 415.
  app.removeContentTypeParser('text/plain');

  registerErrorHandling(app, { exposeInternalErrors: config.nodeEnv !== 'production' });

  await app.register(healthRoutes);

  return app;
}
