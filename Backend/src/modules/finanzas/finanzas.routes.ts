import { z } from 'zod';
import type { SqlConnection } from '../../security/repository.js';
import type { GuardedRoute } from '../operacion/operacion.route.js';
import { conciliacionItem, conciliacionQuery, saldoBody, saldoItem, saldosQuery, trimestralQuery, trimestreItem } from './finanzas.schema.js';
import { PostgresInformesRepository } from './informes.repository.js';
import { PostgresSaldosRepository } from './saldos.repository.js';
import { SaldosService } from './saldos.service.js';

const saldos = (tx: { connection: SqlConnection }) => new SaldosService(new PostgresSaldosRepository(tx.connection));

/** Finanzas: resumen trimestral, saldos de corte y conciliación. Contrato Frontend contratos-finanzas. */
export function finanzasRoutes(route: GuardedRoute) {
  const tag = 'Finanzas';
  route({ method: 'GET', url: '/juntas/:juntaId/informes/resumen-trimestral', permission: 'finanzas.ver', tag,
    summary: 'Resumen financiero trimestral de la junta (saldo calculado frente a saldo de corte)',
    query: trimestralQuery, response: z.array(trimestreItem),
    work: ({ juntaId, tx }, _b, q) => new PostgresInformesRepository(tx.connection).resumenTrimestral(juntaId, q.anio) });
  route({ method: 'GET', url: '/juntas/:juntaId/saldos-bancarios', permission: 'finanzas.ver', tag,
    summary: 'Saldos de corte de las cuentas de la junta', query: saldosQuery, response: z.array(saldoItem),
    work: ({ juntaId, tx }, _b, q) => saldos(tx).listar(juntaId, q) });
  route({ method: 'GET', url: '/juntas/:juntaId/saldos-bancarios/conciliacion', permission: 'finanzas.ver', tag,
    summary: 'Conciliación por cuenta: saldo calculado frente al saldo de corte de la fecha (por defecto, último fin de mes)',
    query: conciliacionQuery, response: z.array(conciliacionItem),
    work: ({ juntaId, tx }, _b, q) => saldos(tx).conciliar(juntaId, q.fechaCorte) });
  // La auditoría del helper guarda solo los nombres de campos: el monto nunca llega a la bitácora.
  route({ method: 'POST', url: '/juntas/:juntaId/saldos-bancarios', permission: 'finanzas.editar', tag,
    summary: 'Registrar el saldo de corte de una cuenta (uno por cuenta y fecha)', body: saldoBody, response: saldoItem, status: 201,
    audit: { action: 'REGISTRAR_SALDO_CORTE', table: 'saldos_bancarios', idKey: 'saldoId' },
    work: ({ juntaId, tx, actor }, b) => saldos(tx).registrar(juntaId, b, actor.id) });
}
