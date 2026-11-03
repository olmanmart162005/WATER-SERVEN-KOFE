import Fastify, { type FastifyInstance } from 'fastify';
import { serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod';
import type { AppConfig } from './config/env.js';
import { registerErrorHandling, sendError } from './errors/error-handler.js';
import { applyCorsHeaders, registerCors } from './plugins/cors.js';
import { registerOpenApi } from './plugins/openapi.js';
import { healthRoutes } from './routes/health.js';
import { registerSecurity, type SecurityRuntime } from './security/routes.js';

export type { AppConfig } from './config/env.js';

export async function buildApp(config: AppConfig, options: { security?: SecurityRuntime } = {}): Promise<FastifyInstance> {
  const app = Fastify({
    logger: config.nodeEnv === 'test' ? false : { redact: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]'] },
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
  if (options.security) await registerSecurity(app, options.security);

  return app;
}
