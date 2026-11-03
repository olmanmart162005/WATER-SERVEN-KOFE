import Fastify, { type FastifyInstance } from 'fastify';
import { healthRoutes } from './routes/health.js';

export type AppConfig = {
  nodeEnv: 'development' | 'test' | 'production';
};

export async function buildApp(config: AppConfig): Promise<FastifyInstance> {
  const app = Fastify({
    logger: config.nodeEnv === 'test' ? false : true,
  });

  await app.register(healthRoutes);

  return app;
}
