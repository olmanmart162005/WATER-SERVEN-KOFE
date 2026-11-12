import { z } from 'zod';
import { resourceId } from '../juntas/juntas.schema.js';

/** Dinero como texto decimal con exactamente dos decimales (contrato Frontend, RULES §7.2). */
export const dinero = z.string().regex(/^-?\d+\.\d{2}$/, 'Importe decimal con dos decimales');
const entero = z.number().int().nonnegative();
const id = z.number().int().positive();
const fecha = z.iso.date();
// La query se valida dos veces (Fastify y el helper): acepta el texto original y el boolean ya transformado.
const booleanoTexto = z.union([z.boolean(), z.enum(['true', 'false']).transform(v => v === 'true')]);

export const paginacion = {
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
};

/** Deja visibles solo los últimos 4 caracteres; 4 o menos se ocultan por completo. */
export function maskDni(dni: string | null): string | null {
  if (dni === null) return null;
  if (dni.length <= 4) return '*'.repeat(dni.length);
  return '*'.repeat(dni.length - 4) + dni.slice(-4);
}

export const conexionParams = z.strictObject({ juntaId: resourceId, conexionId: resourceId });

export const morososQuery = z.strictObject({
  ...paginacion,
  sectorId: resourceId.optional(),
  candidataSuspension: booleanoTexto.optional(),
  q: z.string().trim().min(1).max(100).optional(),
});

export const morosoItem = z.object({
  conexionId: id, codigo: z.string(), abonadoId: id, dni: z.string().nullable(), nombreCompleto: z.string(),
  sector: z.string(), calle: z.string().nullable(), bloque: z.string().nullable(), numeroCasa: z.string().nullable(),
  estadoConexion: z.string(), mesesAdeudados: entero, deudaMensualidades: dinero, deudaOtros: dinero, deudaTotal: dinero,
  desdePeriodo: fecha.nullable(), hastaPeriodo: fecha.nullable(), umbralMeses: entero, candidataSuspension: z.boolean(),
});
export type MorosoItem = z.infer<typeof morosoItem>;

export const morososResponse = z.object({
  items: z.array(morosoItem), total: entero,
  resumen: z.object({ conexiones: entero, deudaTotal: dinero, candidatas: entero }),
});

export const suspensionesQuery = z.strictObject({
  ...paginacion,
  conexionId: resourceId.optional(),
  abiertas: booleanoTexto.optional(),
});

export const suspensionItem = z.object({
  suspensionId: id, conexionId: id, conexionCodigo: z.string(), fechaSuspension: fecha, motivo: z.string(),
  mesesAdeudados: entero.nullable(), fechaReconexion: fecha.nullable(), usuarioId: id,
  usuarioReconexionId: id.nullable(), cargoReconexionId: id.nullable(),
});
export type SuspensionItem = z.infer<typeof suspensionItem>;

export const suspensionesResponse = z.object({ items: z.array(suspensionItem), total: entero });

/** El body es opcional: sin payload equivale a {} (suspensión normal). */
export const suspenderBody = z.preprocess(v => v ?? {}, z.strictObject({
  motivo: z.string().trim().min(1).max(200).optional(),
  forzar: z.boolean().optional(),
}).refine(b => !b.forzar || b.motivo !== undefined, { message: 'La suspensión forzada requiere motivo', path: ['motivo'] }));
export type SuspenderBody = z.infer<typeof suspenderBody>;

export const suspenderResponse = z.object({ suspensionId: id });

export const reconexionResponse = z.object({
  reconectada: z.boolean(), mensualidadesAdeudadas: entero, deudaMensualidades: dinero,
  cargoReconexionId: id.nullable(), saldoReconexion: dinero,
});
export type ReconexionResultado = z.infer<typeof reconexionResponse>;
