import Anthropic from '@anthropic-ai/sdk';
import rateLimit from '@fastify/rate-limit';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { modeloPorDefecto, type AppConfig, type IaConfig } from '../../config/env.js';
import { AppError } from '../../errors/app-error.js';
import { errorResponseSchema } from '../../errors/error-schema.js';
import type { SecurityTx, User } from '../../security/repository.js';
import type { SecurityRuntime } from '../../security/routes.js';
import { resourceId } from '../juntas/juntas.schema.js';
import {
  capacidades, capacidadHabilitada, IA_CATALOGO_VERSION, type ArgumentosGuia, type ArgumentosPeriodoOpcional, type ArgumentosRecaudacion, type Capacidad,
} from './ia.catalogo.js';
import { interpretar, temasSinPermiso, type ClienteMensajes, type ResultadoHerramienta } from './ia.interprete.js';
import { guiaDeUso, PostgresIaRepository } from './ia.repository.js';
import { ClienteGemini } from './ia.gemini.js';
import { capacidadesResponse, consultaInput, consultaResponse, type ConsultaResponse } from './ia.schema.js';

const TAG = 'Asistente IA';
const errors = Object.fromEntries([400, 401, 403, 404, 429, 500, 503, 504].map((code) => [code, errorResponseSchema]));
const params = z.strictObject({ juntaId: resourceId });

/**
 * Acceso al módulo: las cuentas activas de la junta, cada una solo en su propia junta activa (la sesión y la cuenta ya las
 * validó withActor). El superadministrador no entra (decisión del responsable, 2026-12-03, que revierte la del 2026-11-30):
 * se rechaza antes que nada, aunque tenga todos los permisos. Los datos se autorizan después, por capacidad.
 */
async function verificarAcceso(tx: SecurityTx, actor: User, juntaId: number) {
  if (actor.superadmin) throw new AppError('FORBIDDEN', 'El asistente de IA no está disponible para el superadministrador');
  const junta = (await tx.connection.query<{ activa: boolean }>("SELECT estado='activo' AS activa FROM public.juntas WHERE junta_id=$1", [juntaId])).rows[0];
  if (!junta?.activa || actor.juntaId !== juntaId) throw new AppError('FORBIDDEN', 'Junta no disponible o acceso no autorizado');
}

/** Permisos de la cuenta en su junta, leídos de la BD en cada petición (V23): los que su rol tiene asignados, nada más. */
async function permisosDe(tx: SecurityTx, actor: User): Promise<Set<string>> {
  return new Set<string>((await tx.memberships(actor.id))[0]?.permissions ?? []);
}

/** Capacidades que esta cuenta puede usar ahora: habilitadas y con todos sus permisos en la junta. */
async function disponiblesPara(tx: SecurityTx, actor: User, deshabilitadas: readonly string[]): Promise<Capacidad[]> {
  const permisos = await permisosDe(tx, actor);
  return capacidades.filter((c) => capacidadHabilitada(c, deshabilitadas) && c.permisos.every((p) => permisos.has(p)));
}

/** Capacidades con datos que el rol no puede ver (las que no exigen permiso, como la guía, nunca cuentan como vedadas). */
function vedadas(disponibles: readonly Capacidad[], deshabilitadas: readonly string[]): Capacidad[] {
  return capacidades.filter((c) => c.permisos.length > 0 && capacidadHabilitada(c, deshabilitadas) && !disponibles.some((d) => d.codigo === c.codigo));
}

export type IaOpciones = { cliente?: ClienteMensajes };

export async function registerIa(app: FastifyInstance, runtime: SecurityRuntime | undefined, config: AppConfig, opciones: IaOpciones = {}) {
  if (!runtime) return;
  const ia: IaConfig | undefined = config.ia;
  const deshabilitadas = ia?.deshabilitadas ?? [];
  const cliente: ClienteMensajes | undefined = opciones.cliente ?? (!ia ? undefined
    : ia.proveedor === 'gemini' ? new ClienteGemini({ apiKey: ia.apiKey, tiempoEsperaMs: ia.tiempoEsperaMs })
    : (() => {
      const sdk = new Anthropic({ apiKey: ia.apiKey, timeout: ia.tiempoEsperaMs, maxRetries: 1 });
      return { create: (p) => sdk.beta.messages.create(p) } satisfies ClienteMensajes;
    })());
  const modelo = ia?.modelo ?? modeloPorDefecto.gemini;

  await app.register(async (api) => {
    if (!api.hasDecorator('rateLimit')) await api.register(rateLimit, { global: false });
    api.addHook('onSend', async (_request, reply) => { reply.header('Cache-Control', 'no-store'); });
    const identidad = async (request: FastifyRequest) => {
      const header = request.headers.authorization;
      if (!header || !/^Bearer [^\s]+$/.test(header)) throw new AppError('UNAUTHORIZED', 'Se requiere un token de acceso');
      return { ...(await runtime.service.identity(header.slice(7))), ip: request.ip };
    };

    api.get('/juntas/:juntaId/ia/capacidades', {
      schema: { tags: [TAG], summary: 'Catálogo versionado de capacidades del asistente y cuáles puede usar la cuenta', security: [{ bearerAuth: [] }],
        params, querystring: z.strictObject({}), response: { 200: capacidadesResponse, ...errors } },
    }, async (request) => {
      const { juntaId } = params.parse(request.params);
      return runtime.service.withActor(await identidad(request), async (tx, actor) => {
        await verificarAcceso(tx, actor, juntaId);
        const disponibles = new Set((await disponiblesPara(tx, actor, deshabilitadas)).map((c) => c.codigo));
        return {
          catalogoVersion: IA_CATALOGO_VERSION, proveedorConfigurado: cliente !== undefined,
          capacidades: capacidades.map((c) => ({ codigo: c.codigo, nombre: c.nombre, descripcion: c.descripcion, version: c.version, funcion: c.funcion,
            habilitada: capacidadHabilitada(c, deshabilitadas), disponible: disponibles.has(c.codigo), permisos: [...c.permisos], ejemplos: [...c.ejemplos] })),
        };
      });
    });

    api.post('/juntas/:juntaId/ia/consultas', {
      bodyLimit: 32 * 1024,
      // 20 consultas por minuto por IP (las pruebas lo amplían con rateLimitMax, igual que el login).
      config: { rateLimit: { max: runtime.rateLimitMax ?? 20, timeWindow: 60_000 } },
      schema: { tags: [TAG], summary: 'Pregunta en lenguaje natural sobre la junta (abonados, cobros, mora, reclamos, finanzas, conciliación, tarifas, usuarios, bitácora) o sobre cómo usar el sistema (solo lectura)',
        security: [{ bearerAuth: [] }], params, querystring: z.strictObject({}), body: consultaInput, response: { 200: consultaResponse, ...errors } },
    }, async (request): Promise<ConsultaResponse> => {
      const { juntaId } = params.parse(request.params);
      const body = consultaInput.parse(request.body);
      const identity = await identidad(request);
      // 1) Sesión, permiso del módulo y junta: transacción corta, sin esperar al modelo con la conexión abierta.
      const contexto = await runtime.service.withActor(identity, async (tx, actor) => {
        await verificarAcceso(tx, actor, juntaId);
        const disponibles = await disponiblesPara(tx, actor, deshabilitadas);
        const junta = (await tx.connection.query<{ nombre: string }>('SELECT nombre FROM public.juntas WHERE junta_id=$1', [juntaId])).rows[0]!;
        return { disponibles, nombreJunta: junta.nombre, hoy: await new PostgresIaRepository(tx.connection).hoy() };
      });
      // El usuario puede escribir lo que quiera; lo que su rol no puede ver se responde «sin permiso», nunca con datos.
      const sinPermiso = vedadas(contexto.disponibles, deshabilitadas);
      if (contexto.disponibles.length === 0) {
        // Sin ninguna consulta permitida (ni la guía) no se llama al modelo: respuesta fija, sin costo ni datos.
        return { consultaId: randomUUID(), pregunta: body.pregunta, estado: 'sin_datos', capacidades: [], generadaEn: new Date().toISOString(), modelo, catalogoVersion: IA_CATALOGO_VERSION,
          respuesta: sinPermiso.length > 0
            ? `Tu rol no tiene permiso para consultar ${temasSinPermiso(sinPermiso)}, así que no puedo responder con datos. Si lo necesitas, pide al administrador de tu junta que te asigne los permisos de ver de esos módulos.`
            : 'En este momento no hay consultas habilitadas en el asistente.' };
      }
      if (!cliente) throw new AppError('IA_NO_CONFIGURADA', 'El asistente de IA no está configurado en el servidor (falta GEMINI_API_KEY)');

      // 2) Cada función que pida el modelo vuelve a validar sesión, permisos, junta y argumentos en su propia transacción.
      const ejecutar = async (capacidad: Capacidad, entrada: unknown): Promise<ResultadoHerramienta> => {
        const args = capacidad.argumentos.safeParse(entrada ?? {});
        if (!args.success) return { ok: false, interno: false, mensaje: `Argumentos inválidos: ${args.error.issues.map((i) => `${i.path.join('.') || 'argumentos'}: ${i.message}`).join('; ')}` };
        try {
          const datos = await runtime.service.withActor(identity, async (tx, actor) => {
            await verificarAcceso(tx, actor, juntaId);
            if (!capacidadHabilitada(capacidad, deshabilitadas)) throw new AppError('FORBIDDEN', 'Capacidad deshabilitada');
            for (const permiso of capacidad.permisos) await tx.authorize(actor, juntaId, permiso);
            const repo = new PostgresIaRepository(tx.connection);
            // Secciones opcionales (reglas de la junta, invitaciones): solo con su propio permiso, leído otra vez aquí.
            const permisos = await permisosDe(tx, actor);
            const puede = (seccion: string) => { const p = capacidad.permisosOpcionales?.[seccion]; return p !== undefined && permisos.has(p); };
            const periodo = args.data as ArgumentosPeriodoOpcional;
            switch (capacidad.funcion) {
              case 'obtener_resumen_abonados': return repo.resumenAbonados(juntaId);
              case 'obtener_estado_cuentas': return repo.estadoCuentas(juntaId);
              case 'obtener_recaudacion_periodo': return repo.recaudacion(juntaId, args.data as ArgumentosRecaudacion);
              case 'obtener_resumen_reclamos': return repo.reclamos(juntaId, periodo);
              case 'obtener_pagos_por_verificar': return repo.pagosPorVerificar(juntaId);
              case 'obtener_resumen_suspensiones': return repo.suspensiones(juntaId, periodo);
              case 'obtener_resumen_financiero': return repo.finanzas(juntaId, periodo);
              case 'obtener_estado_conciliaciones': return repo.conciliaciones(juntaId);
              case 'obtener_tarifas_y_reglas': return repo.tarifasYReglas(juntaId, puede('reglas'));
              case 'obtener_resumen_usuarios': return repo.usuarios(juntaId, puede('invitaciones'));
              case 'obtener_actividad_bitacora': return repo.bitacora(juntaId, periodo);
              case 'obtener_guia_de_uso': return guiaDeUso(args.data as ArgumentosGuia, permisos);
            }
          });
          return { ok: true, datos, argumentos: args.data as Record<string, unknown> };
        } catch (error) {
          // Sesión revocada o permiso retirado a mitad de la consulta: se corta todo, no se le pasa al modelo.
          if (error instanceof AppError && (error.code === 'UNAUTHORIZED' || error.code === 'FORBIDDEN')) throw error;
          if (error instanceof AppError && error.statusCode < 500) return { ok: false, interno: false, mensaje: error.message };
          request.log.error({ err: error, capacidad: capacidad.codigo }, 'Fallo de datos en el asistente de IA');
          return { ok: false, interno: true, mensaje: 'Error interno al consultar la base de datos.' };
        }
      };

      const resultado = await interpretar({ cliente, modelo, hoy: contexto.hoy, nombreJunta: contexto.nombreJunta,
        disponibles: contexto.disponibles, sinPermiso, historial: body.historial ?? [], pregunta: body.pregunta, ejecutar });
      // Registro técnico sin el texto de la pregunta ni cifras.
      request.log.info({ junta: juntaId, capacidades: resultado.capacidadesUsadas.map((c) => c.codigo), falloDatos: resultado.falloDatos,
        cifrasDescartadas: resultado.cifrasDescartadas ?? 0 }, 'Consulta al asistente de IA');
      const error = resultado.falloDatos;
      return {
        consultaId: randomUUID(), pregunta: body.pregunta,
        respuesta: error ? 'No se pudo verificar la información en la base de datos en este momento, así que no doy cifras. Intente de nuevo en unos minutos.' : resultado.texto,
        estado: error ? 'error_datos' : resultado.capacidadesUsadas.length > 0 ? 'respondida' : 'sin_datos',
        capacidades: resultado.capacidadesUsadas as ConsultaResponse['capacidades'],
        generadaEn: new Date().toISOString(), modelo, catalogoVersion: IA_CATALOGO_VERSION,
      };
    });
  }, { prefix: config.apiPrefix ?? '' });
}
