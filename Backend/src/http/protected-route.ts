import type { FastifyInstance, HTTPMethods } from 'fastify';
import { z } from 'zod';
import { AppError } from '../errors/app-error.js';
import { errorResponseSchema } from '../errors/error-schema.js';
import type { SecurityService } from '../security/service.js';
import type { SecurityTx, User } from '../security/repository.js';
import type { AuditDetail } from '../audit/write-audit.js';

export type RouteParams = Record<string, number>;

export type AuditEntry = {
  table: string; action: string; recordId: number | null; juntaId: number | null; module: string; detail: AuditDetail;
};

export type ProtectedRouteOptions<S, B, Q> = {
  method: HTTPMethods; url: string; permission: string; summary: string; tag: string;
  params?: z.ZodObject; body?: z.ZodType<B>; query?: z.ZodType<Q>; response: z.ZodType;
  rootOnly?: boolean; status?: number;
  audit?: (value: unknown, p: RouteParams, body: B) => AuditEntry;
  work: (services: S, p: RouteParams, body: B, query: Q, tx: SecurityTx, actor: User, ip: string) => Promise<unknown>;
};

export const errorResponses = {
  400: errorResponseSchema, 401: errorResponseSchema, 403: errorResponseSchema, 404: errorResponseSchema,
  409: errorResponseSchema, 429: errorResponseSchema, 500: errorResponseSchema,
};

const empty = z.strictObject({});

export function parsed<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new AppError('VALIDATION_ERROR', 'Datos invalidos', result.error.issues.map(i => ({ path: i.path.join('.'), message: i.message })));
  }
  return result.data;
}

/**
 * Rutas autenticadas bajo /juntas/:juntaId: token Bearer, sesión vigente, permiso de la junta,
 * bloqueo de la junta y operación + auditoría en la misma transacción. Respuestas no-store.
 * Debe llamarse dentro de un plugin registrado (app.register), una vez por plugin.
 */
export function createProtectedRouter<S>(api: FastifyInstance, service: SecurityService, makeServices: (tx: SecurityTx) => S) {
  api.addHook('onSend', async (_req, reply) => { reply.header('Cache-Control', 'no-store'); });
  return function route<B, Q>(options: ProtectedRouteOptions<S, B, Q>) {
    const status = options.status ?? 200;
    const hasParams = options.url.includes(':');
    if (hasParams && !options.params) throw new Error(`La ruta ${options.url} requiere esquema de params`);
    api.route({
      method: options.method, url: options.url,
      schema: {
        tags: [options.tag], summary: options.summary, security: [{ bearerAuth: [] }],
        ...(hasParams ? { params: options.params } : {}), querystring: options.query ?? empty,
        ...(options.body ? { body: options.body } : {}), response: { [status]: options.response, ...errorResponses },
      },
      handler: async (request, reply) => {
        const auth = request.headers.authorization;
        if (!auth || !/^Bearer [^\s]+$/.test(auth)) throw new AppError('UNAUTHORIZED', 'Se requiere un token de acceso');
        const identity = { ...await service.identity(auth.slice(7)), ip: request.ip };
        const p = (hasParams ? parsed(options.params!, request.params) : {}) as RouteParams;
        const body = options.body ? parsed(options.body, request.body) : undefined as B;
        const query = (options.query ? parsed(options.query, request.query) : parsed(empty, request.query)) as Q;
        const result = await service.withActor(identity, async (tx, actor) => {
          if (options.rootOnly && !actor.superadmin) throw new AppError('FORBIDDEN', 'Se requiere superadministracion');
          if (p.juntaId !== undefined) {
            if (!options.rootOnly) await tx.authorize(actor, p.juntaId, options.permission);
            const target = (await tx.rows<{ id: number }>('SELECT junta_id AS id FROM public.juntas WHERE junta_id=$1 FOR UPDATE', [p.juntaId]))[0];
            if (!target) throw new AppError('NOT_FOUND', 'La junta no existe');
          }
          if (body && typeof body === 'object' && 'juntaId' in body && body.juntaId !== undefined && body.juntaId !== p.juntaId) {
            throw new AppError('BAD_REQUEST', 'La junta del cuerpo debe coincidir con la ruta');
          }
          const value = await options.work(makeServices(tx), p, body, query, tx, actor, request.ip);
          if (options.audit) {
            const entry = options.audit(value, p, body);
            await tx.audit(actor.id, entry.juntaId, entry.action, entry.table, entry.recordId, entry.detail, entry.module, request.ip);
          }
          return value;
        });
        return status === 204 ? reply.code(status).send() : reply.code(status).send(result);
      },
    });
  };
}
