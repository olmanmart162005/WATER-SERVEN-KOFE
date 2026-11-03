import Fastify, { type FastifyInstance } from 'fastify';
import { serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod';
import type { AppConfig } from './config/env.js';
import { registerErrorHandling } from './errors/error-handler.js';
import { registerCors } from './plugins/cors.js';
import { registerOpenApi } from './plugins/openapi.js';
import { healthRoutes } from './routes/health.js';

export type { AppConfig } from './config/env.js';

export async function buildApp(config: AppConfig): Promise<FastifyInstance> {
  const app = Fastify({
    logger: config.nodeEnv !== 'test',
    bodyLimit: config.bodyLimit,
  });

  // Los esquemas Zod de cada ruta validan la entrada y serializan la salida.
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  // La API solo habla JSON: cualquier otro Content-Type responde 415.
  app.removeContentTypeParser('text/plain');

  registerErrorHandling(app, { exposeInternalErrors: config.nodeEnv !== 'production' });

  await registerCors(app, config.corsOrigins);
  await registerOpenApi(app);

  await app.register(healthRoutes);

  return app;
}
