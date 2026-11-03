import type { FastifyInstance } from 'fastify';
import { buildApp, type AppConfig } from '../src/app.js';

export function testConfig(overrides: Partial<AppConfig> = {}): AppConfig {
  return {
    nodeEnv: 'test',
    host: '0.0.0.0',
    port: 3000,
    corsOrigins: ['http://localhost:5173'],
    bodyLimit: 1048576,
    exposeErrors: false,
    ...overrides,
  };
}

export async function buildTestApp(
  overrides: Partial<AppConfig> = {},
  setup?: (app: FastifyInstance) => void | Promise<void>,
): Promise<FastifyInstance> {
  const app = await buildApp(testConfig(overrides));
  if (setup) await setup(app);
  await app.ready();
  return app;
}
