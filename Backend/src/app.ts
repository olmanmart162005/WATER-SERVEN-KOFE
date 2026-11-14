import Fastify, { type FastifyInstance } from 'fastify';
import { serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod';
import type { AppConfig } from './config/env.js';
import { registerErrorHandling, sendError } from './errors/error-handler.js';
import { applyCorsHeaders, registerCors } from './plugins/cors.js';
import { registerOpenApi } from './plugins/openapi.js';
import { registerFrontend } from './plugins/frontend.js';
import { healthRoutes } from './routes/health.js';
import { registerSecurity, type SecurityRuntime } from './security/routes.js';
import { registerRegistro } from './modules/registro/registro.routes.js';
import type { RegistroMailer } from './modules/registro/registro.service.js';

export type { AppConfig } from './config/env.js';

export async function buildApp(config: AppConfig, options: { security?: SecurityRuntime; registroMailer?: RegistroMailer } = {}): Promise<FastifyInstance> {
  const app = Fastify({
    logger: config.nodeEnv === 'test' ? false : { redact: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]'] },
    bodyLimit: config.bodyLimit,
    trustProxy: config.trustProxy ?? false,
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
  await registerOpenApi(app, config.apiPrefix);

  await app.register(healthRoutes);
  if (options.security) {
    const security = options.security;
    if (config.apiPrefix) await app.register(async api => { await registerSecurity(api, security, config.apiPrefix); }, { prefix: config.apiPrefix });
    else await registerSecurity(app, security);
  }

  await registerRegistro(app, options.security, config, options.registroMailer);
  await registerFrontend(app, config.frontendDist, config.apiPrefix);
  return app;
}
