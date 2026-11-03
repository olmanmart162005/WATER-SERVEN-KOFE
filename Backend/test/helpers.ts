import type { FastifyInstance } from 'fastify';
import { buildApp, type AppConfig } from '../src/app.js';

export async function buildTestApp(overrides: Partial<AppConfig> = {}): Promise<FastifyInstance> {
  const app = await buildApp({ nodeEnv: 'test', ...overrides });
  await app.ready();
  return app;
}
