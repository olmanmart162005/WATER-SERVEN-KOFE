import { z } from 'zod';
import { isoDate, nullableText, pageFields, positiveMoney } from './operacion.schema.js';

export const cargoQuerySchema = z.strictObject({
  estado: z.enum(['pendiente', 'parcial', 'pagado', 'anulado']).optional(),
  tipo: z.enum(['mensualidad', 'reconexion', 'pegue', 'multa']).optional(), ...pageFields,
});
export const generarMensualidadesSchema = z.strictObject({ periodo: isoDate });
export const pegueSchema = z.strictObject({ monto: positiveMoney.optional(), fechaVencimiento: isoDate.optional() });
export const anticipadosSchema = z.strictObject({ meses: z.number().int().min(1).max(24) });
export const anularCargoSchema = z.strictObject({ motivo: z.string().trim().min(1).max(200) });
export const cargoResponse = z.object({
  cargoId: z.number(), juntaId: z.number(), conexionId: z.number(),
  tipo: z.enum(['mensualidad', 'reconexion', 'pegue', 'multa']), periodo: nullableText, descripcion: nullableText,
  monto: z.string(), pagado: z.string(), saldo: z.string(), fechaEmision: z.string(), fechaVencimiento: z.string(),
  estado: z.enum(['pendiente', 'parcial', 'pagado', 'anulado']), tarifaId: z.number().nullable(),
});
export const mensualidadesResponse = z.object({ creadas: z.number() });
export const anticipadosResponse = z.object({ creados: z.number() });
export type CargoQuery = z.infer<typeof cargoQuerySchema>;
export type PegueInput = z.infer<typeof pegueSchema>;
export type Cargo = z.infer<typeof cargoResponse>;
