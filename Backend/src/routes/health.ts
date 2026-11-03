import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { errorResponseSchema } from '../errors/error-schema.js';

export const healthRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get(
    '/health',
    {
      schema: {
        tags: ['Sistema'],
        summary: 'Estado del servidor',
        response: {
          200: z.object({ status: z.literal('ok') }),
          500: errorResponseSchema,
        },
      },
    },
    async () => ({ status: 'ok' as const }),
  );
};
