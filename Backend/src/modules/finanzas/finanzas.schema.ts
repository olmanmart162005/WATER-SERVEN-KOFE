import { z } from 'zod';
import { resourceId } from '../juntas/juntas.schema.js';
import { idSchema, isoDate } from '../operacion/operacion.schema.js';

/** Dinero de salida: texto decimal con exactamente dos decimales, producido en SQL (RULES §7.2). */
export const dinero = z.string().regex(/^-?\d+\.\d{2}$/, 'Importe decimal con dos decimales');
/** Saldo de entrada: puede ser negativo (sobregiro) y cabe en numeric(14,2). */
export const montoEntrada = z.string().trim().regex(/^-?\d{1,12}(\.\d{1,2})?$/, 'Importe decimal con hasta dos decimales');
const id = z.number().int().positive();
const nullableText = z.string().nullable();

// La query se valida dos veces (Fastify y el helper): los coerce deben ser idempotentes.
export const trimestralQuery = z.strictObject({ anio: z.coerce.number().int().min(2000).max(2100).optional() });

export const trimestreItem = z.object({
  anio: z.number().int(), trimestre: z.number().int().min(1).max(4), inicio: isoDate, fin: isoDate,
  saldoInicial: dinero, ingresosMensualidades: dinero, otrosIngresos: dinero, gastos: dinero, saldoCalculado: dinero,
  saldoRegistrado: dinero.nullable(), diferencia: dinero.nullable(),
});
export type TrimestreItem = z.infer<typeof trimestreItem>;

export const saldosQuery = z.strictObject({ cuentaId: resourceId.optional(), desde: isoDate.optional(), hasta: isoDate.optional() })
  .refine(q => !q.desde || !q.hasta || q.hasta >= q.desde, { message: 'hasta no puede ser anterior a desde', path: ['hasta'] });
export type SaldosFiltro = z.infer<typeof saldosQuery>;

export const saldoBody = z.strictObject({ cuentaId: idSchema, fechaCorte: isoDate, saldo: montoEntrada });
export type SaldoBody = z.infer<typeof saldoBody>;

export const saldoItem = z.object({
  saldoId: id, cuentaId: id, cuentaAlias: nullableText, fechaCorte: isoDate, saldo: dinero, usuarioId: id,
});
export type SaldoItem = z.infer<typeof saldoItem>;

export const conciliacionQuery = z.strictObject({ fechaCorte: isoDate.optional() });

export const conciliacionItem = z.object({
  cuentaId: id, alias: nullableText, saldoRegistrado: dinero.nullable(), saldoCalculado: dinero, diferencia: dinero.nullable(),
});
export type ConciliacionItem = z.infer<typeof conciliacionItem>;
