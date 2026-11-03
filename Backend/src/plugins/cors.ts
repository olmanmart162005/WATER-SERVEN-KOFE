import cors from '@fastify/cors';
import type { FastifyInstance } from 'fastify';

/** Solo los orígenes listados (sin comodín) pueden llamar a la API desde el navegador. */
export async function registerCors(app: FastifyInstance, origins: string[]): Promise<void> {
  await app.register(cors, {
    origin: origins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });
}
