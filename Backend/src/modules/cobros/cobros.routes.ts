import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { createProtectedRouter } from '../../http/protected-route.js';
import type { SecurityService } from '../../security/service.js';
import { resourceId } from '../juntas/juntas.schema.js';
import {
  conexionParams, morososQuery, morososResponse, reconexionResponse, suspenderBody, suspenderResponse, suspensionesQuery, suspensionesResponse,
} from './cobros.schema.js';
import { PostgresMorososRepository } from './morosos.repository.js';
import { PostgresSuspensionesRepository } from './suspensiones.repository.js';
import { SuspensionesService } from './suspensiones.service.js';

const juntaParams = z.strictObject({ juntaId: resourceId });

/**
 * Cobros: morosos, suspensiones y reconexiones. Las mutaciones no auditan aquí:
 * sp_suspender_conexion y sp_reconectar_conexion escriben la bitácora en la misma transacción.
 */
export async function registerCobros(app: FastifyInstance, service: SecurityService): Promise<void> {
  await app.register(async api => {
    const route = createProtectedRouter(api, service, tx => ({
      morosos: new PostgresMorososRepository(tx.connection),
      suspensiones: new SuspensionesService(new PostgresSuspensionesRepository(tx.connection)),
    }));
    route({
      method: 'GET', url: '/juntas/:juntaId/morosos', permission: 'cobros.ver', tag: 'Cobros',
      summary: 'Reporte de morosos de la junta con candidatas a suspensión', params: juntaParams,
      query: morososQuery, response: morososResponse,
      work: (s, p, _b, q) => s.morosos.listar(p.juntaId!, q),
    });
    route({
      method: 'GET', url: '/juntas/:juntaId/suspensiones', permission: 'cobros.ver', tag: 'Cobros',
      summary: 'Historial de suspensiones de la junta', params: juntaParams,
      query: suspensionesQuery, response: suspensionesResponse,
      work: (s, p, _b, q) => s.suspensiones.historial(p.juntaId!, q),
    });
    route({
      method: 'POST', url: '/juntas/:juntaId/conexiones/:conexionId/suspension', permission: 'cobros.suspender', tag: 'Cobros',
      summary: 'Suspender una conexión morosa (forzar exige motivo)', params: conexionParams, status: 201,
      body: suspenderBody, response: suspenderResponse,
      work: (s, p, b, _q, _tx, actor) => s.suspensiones.suspender(p.juntaId!, p.conexionId!, actor.id, b),
    });
    route({
      method: 'POST', url: '/juntas/:juntaId/conexiones/:conexionId/reconexion', permission: 'cobros.suspender', tag: 'Cobros',
      summary: 'Reconectar una conexión suspendida (genera el cargo de reconexión una sola vez)', params: conexionParams,
      response: reconexionResponse,
      work: (s, p, _b, _q, tx, actor, ip) => s.suspensiones.reconectar(p.juntaId!, p.conexionId!, actor.id,
        cargoId => tx.audit(actor.id, p.juntaId!, 'CARGO_RECONEXION_CREADO', 'cargos', cargoId, { conexionId: p.conexionId! }, 'cobros', ip)),
    });
  });
}
