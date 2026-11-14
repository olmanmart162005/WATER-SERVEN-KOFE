import type { FastifyInstance, HTTPMethods } from 'fastify';
import { z } from 'zod';
import { AppError } from '../../errors/app-error.js';
import { errorResponseSchema } from '../../errors/error-schema.js';
import type { SecurityService } from '../../security/service.js';
import type { SecurityTx, User } from '../../security/repository.js';
import { FinanzasService } from './finanzas.service.js';
import { PostgresFinanzasRepository } from './finanzas.repository.js';
import {
  resourceId,
  createCategoriaSchema,
  updateCategoriaSchema,
  queryCategoriasSchema,
  categoriaResponseSchema,
  createCuentaSchema,
  updateCuentaSchema,
  queryCuentasSchema,
  cuentaResponseSchema,
  tipoCargoEnum,
  updateMapeoCargoSchema,
  mapeoCargoResponseSchema,
  createMovimientoManualSchema,
  anularMovimientoSchema,
  filtroMovimientosSchema,
  movimientoResponseSchema,
  createSaldoBancarioSchema,
  filtroSaldosSchema,
  saldoBancarioResponseSchema,
  filtroTrimestralSchema,
  resumenTrimestralResponseSchema,
  estadoFinanzasSchema,
} from './finanzas.schema.js';

const empty = z.strictObject({});
const errors = {
  400: errorResponseSchema,
  401: errorResponseSchema,
  403: errorResponseSchema,
  404: errorResponseSchema,
  409: errorResponseSchema,
  429: errorResponseSchema,
  500: errorResponseSchema,
};

function parsed<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new AppError(
      'VALIDATION_ERROR',
      'Datos invalidos',
      result.error.issues.map(i => ({ path: i.path.join('.'), message: i.message }))
    );
  }
  return result.data;
}

export async function registerFinanzasRoutes(app: FastifyInstance, service: SecurityService) {
  await app.register(async api => {
    api.addHook('onSend', async (_req, reply) => {
      reply.header('Cache-Control', 'no-store');
    });

    function route<B, Q, P = Record<string, unknown>>(options: {
      method: HTTPMethods;
      url: string;
      permission: string;
      summary: string;
      paramsSchema?: z.ZodType<P>;
      body?: z.ZodType<B>;
      query?: z.ZodType<Q>;
      response: z.ZodType;
      rootOnly?: boolean;
      status?: number;
      table?: string;
      action?: string;
      work: (
        finanzas: FinanzasService,
        p: { juntaId?: number; registroId?: number; tipoCargo?: string },
        body: B,
        query: Q,
        tx: SecurityTx,
        actor: User
      ) => Promise<unknown>;
    }) {
      const status = options.status ?? 200;
      api.route({
        method: options.method,
        url: options.url,
        schema: {
          tags: ['Finanzas'],
          summary: options.summary,
          security: [{ bearerAuth: [] }],
          ...(options.paramsSchema ? { params: options.paramsSchema } : {}),
          querystring: options.query ?? empty,
          ...(options.body ? { body: options.body } : {}),
          response: { [status]: options.response, ...errors },
        },
        handler: async (request, reply) => {
          const auth = request.headers.authorization;
          if (!auth || !/^Bearer [^\s]+$/.test(auth)) {
            throw new AppError('UNAUTHORIZED', 'Se requiere un token de acceso');
          }
          const identity = { ...(await service.identity(auth.slice(7))), ip: request.ip };
          const p = (options.paramsSchema
            ? parsed(options.paramsSchema, request.params)
            : {}) as { juntaId?: number; registroId?: number; tipoCargo?: string };
          const body = options.body ? parsed(options.body, request.body) : (undefined as B);
          const query = (options.query ? parsed(options.query, request.query) : parsed(empty, request.query)) as Q;

          const result = await service.withActor(identity, async (tx, actor) => {
            if (options.rootOnly && !actor.superadmin) {
              throw new AppError('FORBIDDEN', 'Se requiere rol superadmin');
            }

            if (p.juntaId !== undefined) {
              if (!options.rootOnly) {
                await tx.authorize(actor, p.juntaId, options.permission);
              }
              const target = (
                await tx.rows<{ id: number }>('SELECT junta_id AS id FROM public.juntas WHERE junta_id=$1 FOR UPDATE', [
                  p.juntaId,
                ])
              )[0];
              if (!target) throw new AppError('NOT_FOUND', 'La junta no existe');
            } else if (!options.rootOnly) {
              if (!actor.active) throw new AppError('FORBIDDEN', 'Usuario inactivo');
            }

            if (body && typeof body === 'object' && 'juntaId' in body && (body as { juntaId?: number }).juntaId !== undefined) {
              if (p.juntaId !== undefined && (body as { juntaId?: number }).juntaId !== p.juntaId) {
                throw new AppError('BAD_REQUEST', 'La junta del cuerpo debe coincidir con la de la ruta');
              }
            }

            const repo = new PostgresFinanzasRepository(tx.connection);
            const finanzas = new FinanzasService(repo);
            const value = await options.work(finanzas, p, body as B, query, tx, actor);

            if (options.action && options.table) {
              const record = value as Record<string, unknown> | undefined;
              const id =
                p.registroId ??
                (record?.categoriaId as number | undefined) ??
                (record?.cuentaId as number | undefined) ??
                (record?.movimientoId as number | undefined) ??
                (record?.saldoId as number | undefined);

              const auditJunta = p.juntaId ?? (record?.juntaId as number | null | undefined) ?? null;

              await tx.audit(
                actor.id,
                auditJunta,
                options.action,
                options.table,
                Number.isFinite(id) ? (id as number) : null,
                { fields: body && typeof body === 'object' ? Object.keys(body) : [] },
                'finanzas',
                request.ip
              );
            }

            return value;
          });

          return status === 204 ? reply.code(status).send() : reply.code(status).send(result);
        },
      });
    }

    // ==========================================
    // 1. Categorías Financieras (Catálogo Global)
    // ==========================================
    route({
      method: 'GET',
      url: '/finanzas/categorias',
      permission: 'finanzas.ver',
      summary: 'Listar categorias financieras de ingresos y egresos',
      query: queryCategoriasSchema,
      response: z.array(categoriaResponseSchema),
      work: (finanzas, _p, _b, q) => finanzas.listarCategorias(q),
    });

    route({
      method: 'POST',
      url: '/finanzas/categorias',
      permission: 'finanzas.editar',
      summary: 'Superadmin: Crear categoria financiera',
      rootOnly: true,
      body: createCategoriaSchema,
      response: categoriaResponseSchema,
      status: 201,
      table: 'categorias_financieras',
      action: 'CREAR_CATEGORIA_FINANCIERA',
      work: (finanzas, _p, b) => finanzas.crearCategoria(b),
    });

    route({
      method: 'PATCH',
      url: '/finanzas/categorias/:registroId',
      permission: 'finanzas.editar',
      summary: 'Superadmin: Editar categoria financiera',
      rootOnly: true,
      paramsSchema: z.strictObject({ registroId: resourceId }),
      body: updateCategoriaSchema,
      response: categoriaResponseSchema,
      table: 'categorias_financieras',
      action: 'EDITAR_CATEGORIA_FINANCIERA',
      work: (finanzas, p, b) => finanzas.actualizarCategoria(p.registroId!, b),
    });

    route({
      method: 'PATCH',
      url: '/finanzas/categorias/:registroId/estado',
      permission: 'finanzas.editar',
      summary: 'Superadmin: Activar o desactivar categoria financiera',
      rootOnly: true,
      paramsSchema: z.strictObject({ registroId: resourceId }),
      body: estadoFinanzasSchema,
      response: z.null(),
      status: 204,
      table: 'categorias_financieras',
      action: 'ESTADO_CATEGORIA_FINANCIERA',
      work: (finanzas, p, b) => finanzas.cambiarEstadoCategoria(p.registroId!, b.activo),
    });

    // ==========================================
    // 2. Cuentas Bancarias y Cajas (Por Junta)
    // ==========================================
    route({
      method: 'GET',
      url: '/juntas/:juntaId/finanzas/cuentas',
      permission: 'finanzas.ver',
      summary: 'Listar cuentas bancarias y cajas de la junta',
      paramsSchema: z.strictObject({ juntaId: resourceId }),
      query: queryCuentasSchema,
      response: z.array(cuentaResponseSchema),
      work: (finanzas, p, _b, q) => finanzas.listarCuentas(p.juntaId!, q),
    });

    route({
      method: 'POST',
      url: '/juntas/:juntaId/finanzas/cuentas',
      permission: 'finanzas.editar',
      summary: 'Registrar cuenta bancaria o caja para la junta',
      paramsSchema: z.strictObject({ juntaId: resourceId }),
      body: createCuentaSchema,
      response: cuentaResponseSchema,
      status: 201,
      table: 'cuentas_bancarias',
      action: 'CREAR_CUENTA_BANCARIA',
      work: (finanzas, p, b) => finanzas.crearCuenta(p.juntaId!, b),
    });

    route({
      method: 'PATCH',
      url: '/juntas/:juntaId/finanzas/cuentas/:registroId',
      permission: 'finanzas.editar',
      summary: 'Editar informacion de cuenta bancaria o caja',
      paramsSchema: z.strictObject({ juntaId: resourceId, registroId: resourceId }),
      body: updateCuentaSchema,
      response: cuentaResponseSchema,
      table: 'cuentas_bancarias',
      action: 'EDITAR_CUENTA_BANCARIA',
      work: (finanzas, p, b) => finanzas.actualizarCuenta(p.juntaId!, p.registroId!, b),
    });

    route({
      method: 'PATCH',
      url: '/juntas/:juntaId/finanzas/cuentas/:registroId/estado',
      permission: 'finanzas.editar',
      summary: 'Activar o desactivar cuenta bancaria o caja',
      paramsSchema: z.strictObject({ juntaId: resourceId, registroId: resourceId }),
      body: estadoFinanzasSchema,
      response: z.null(),
      status: 204,
      table: 'cuentas_bancarias',
      action: 'ESTADO_CUENTA_BANCARIA',
      work: (finanzas, p, b) => finanzas.cambiarEstadoCuenta(p.juntaId!, p.registroId!, b.activo),
    });

    // ==========================================
    // 3. Mapeo de Cargos a Categorías
    // ==========================================
    route({
      method: 'GET',
      url: '/finanzas/mapeos-cargos',
      permission: 'finanzas.ver',
      summary: 'Consultar mapeo de tipos de cargos del sistema a categorias financieras',
      response: z.array(mapeoCargoResponseSchema),
      work: finanzas => finanzas.listarMapeosCargos(),
    });

    route({
      method: 'PATCH',
      url: '/finanzas/mapeos-cargos/:tipoCargo',
      permission: 'finanzas.editar',
      summary: 'Superadmin: Modificar la categoria asociada a un tipo de cargo',
      rootOnly: true,
      paramsSchema: z.strictObject({ tipoCargo: tipoCargoEnum }),
      body: updateMapeoCargoSchema,
      response: mapeoCargoResponseSchema,
      table: 'mapeo_cargo_categoria',
      action: 'EDITAR_MAPEO_CARGO',
      work: (finanzas, p, b) => finanzas.actualizarMapeoCargo(p.tipoCargo!, b.categoriaId),
    });

    // ==========================================
    // 4. Movimientos (Libro Mayor)
    // ==========================================
    route({
      method: 'GET',
      url: '/juntas/:juntaId/finanzas/movimientos',
      permission: 'finanzas.ver',
      summary: 'Consultar libro de movimientos (ingresos y egresos) con filtros',
      paramsSchema: z.strictObject({ juntaId: resourceId }),
      query: filtroMovimientosSchema,
      response: z.array(movimientoResponseSchema),
      work: (finanzas, p, _b, q) => finanzas.listarMovimientos(p.juntaId!, q),
    });

    route({
      method: 'GET',
      url: '/juntas/:juntaId/finanzas/movimientos/:registroId',
      permission: 'finanzas.ver',
      summary: 'Consultar detalle de un movimiento especifico',
      paramsSchema: z.strictObject({ juntaId: resourceId, registroId: resourceId }),
      response: movimientoResponseSchema,
      work: (finanzas, p) => finanzas.consultarMovimiento(p.juntaId!, p.registroId!),
    });

    route({
      method: 'POST',
      url: '/juntas/:juntaId/finanzas/movimientos/gastos',
      permission: 'finanzas.editar',
      summary: 'Registrar gasto operativo manual (egreso)',
      paramsSchema: z.strictObject({ juntaId: resourceId }),
      body: createMovimientoManualSchema,
      response: movimientoResponseSchema,
      status: 201,
      table: 'movimientos',
      action: 'CREAR_GASTO_MANUAL',
      work: (finanzas, p, b, _q, _tx, actor) => finanzas.registrarGastoManual(p.juntaId!, actor.id, b),
    });

    route({
      method: 'POST',
      url: '/juntas/:juntaId/finanzas/movimientos/ingresos',
      permission: 'finanzas.editar',
      summary: 'Registrar ingreso manual no proveniente de recibos',
      paramsSchema: z.strictObject({ juntaId: resourceId }),
      body: createMovimientoManualSchema,
      response: movimientoResponseSchema,
      status: 201,
      table: 'movimientos',
      action: 'CREAR_INGRESO_MANUAL',
      work: (finanzas, p, b, _q, _tx, actor) => finanzas.registrarIngresoManual(p.juntaId!, actor.id, b),
    });

    route({
      method: 'POST',
      url: '/juntas/:juntaId/finanzas/movimientos/:registroId/anular',
      permission: 'finanzas.editar',
      summary: 'Anular movimiento manual indicando motivo',
      paramsSchema: z.strictObject({ juntaId: resourceId, registroId: resourceId }),
      body: anularMovimientoSchema,
      response: movimientoResponseSchema,
      table: 'movimientos',
      action: 'ANULAR_MOVIMIENTO',
      work: (finanzas, p, b, _q, _tx, actor) => finanzas.anularMovimiento(p.juntaId!, p.registroId!, actor.id, b),
    });

    // ==========================================
    // 5. Saldos Bancarios (Arqueos / Conciliación)
    // ==========================================
    route({
      method: 'GET',
      url: '/juntas/:juntaId/finanzas/saldos',
      permission: 'finanzas.ver',
      summary: 'Consultar historial de saldos registrados por cuenta y fecha de corte',
      paramsSchema: z.strictObject({ juntaId: resourceId }),
      query: filtroSaldosSchema,
      response: z.array(saldoBancarioResponseSchema),
      work: (finanzas, p, _b, q) => finanzas.listarSaldos(p.juntaId!, q),
    });

    route({
      method: 'POST',
      url: '/juntas/:juntaId/finanzas/saldos',
      permission: 'finanzas.editar',
      summary: 'Registrar arqueo o saldo a fecha de corte para una cuenta',
      paramsSchema: z.strictObject({ juntaId: resourceId }),
      body: createSaldoBancarioSchema,
      response: saldoBancarioResponseSchema,
      status: 201,
      table: 'saldos_bancarios',
      action: 'REGISTRAR_SALDO_BANCARIO',
      work: (finanzas, p, b, _q, _tx, actor) => finanzas.registrarSaldo(p.juntaId!, actor.id, b),
    });

    // ==========================================
    // 6. Resumen Trimestral y Reportes
    // ==========================================
    route({
      method: 'GET',
      url: '/juntas/:juntaId/finanzas/resumen-trimestral',
      permission: 'finanzas.ver',
      summary: 'Consultar resumen financiero trimestral consolidado (ingresos, gastos, arqueos y diferencia)',
      paramsSchema: z.strictObject({ juntaId: resourceId }),
      query: filtroTrimestralSchema,
      response: z.array(resumenTrimestralResponseSchema),
      work: (finanzas, p, _b, q) => finanzas.obtenerResumenTrimestral(p.juntaId!, q),
    });
  });
}
