import Fastify, { type FastifyInstance } from 'fastify';
import { serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod';
import type { AppConfig } from './config/env.js';
import { registerErrorHandling, sendError } from './errors/error-handler.js';
import { applyCorsHeaders, registerCors } from './plugins/cors.js';
import { registerOpenApi } from './plugins/openapi.js';
import { healthRoutes } from './routes/health.js';

export type { AppConfig } from './config/env.js';

export async function buildApp(config: AppConfig): Promise<FastifyInstance> {
  const app = Fastify({
    logger: config.nodeEnv !== 'test',
    bodyLimit: config.bodyLimit,
    // Estos errores ocurren antes del ruteo: no pasan por los hooks de CORS ni por setErrorHandler.
    frameworkErrors: (_error, request, reply) => {
      applyCorsHeaders(request, reply, config.corsOrigins);
      return sendError(reply, 'BAD_REQUEST', 'Petición mal formada');
    },
  });

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  // La API solo habla JSON: cualquier otro Content-Type responde 415.
  app.removeContentTypeParser('text/plain');

  registerErrorHandling(app, { exposeInternalErrors: config.exposeErrors });

  await registerCors(app, config.corsOrigins);
  await registerOpenApi(app);

  await app.register(healthRoutes);

  return app;
}
