import { z } from 'zod';

const montoRegex = /^\d+(\.\d{1,2})?$/;

const montoSchema = z.union([
  z.string().trim().regex(montoRegex, 'Debe ingresar un monto válido'),
  z.number().nonnegative('El monto no puede ser negativo').transform((n) => n.toFixed(2)),
]);

export const configuracionJuntaSchema = z.preprocess(
  (val: any) => {
    if (typeof val === 'object' && val !== null) {
      return {
        mesesSuspension: val.mesesSuspension ?? val.mesesMora,
        diaVencimientoMes: val.diaVencimientoMes ?? val.diaVencimiento,
        moneda: val.moneda,
        costoReconexion: val.costoReconexion,
        costoPegue: val.costoPegue,
        multaInasistencia: val.multaInasistencia,
        costoReposicionTalonario: val.costoReposicionTalonario ?? val.reposicionTalonario,
      };
    }
    return val;
  },
  z.object({
    mesesSuspension: z.coerce.number().int('Meses de suspensión debe ser entero').min(1, 'Mínimo 1 mes').max(24, 'Máximo 24 meses'),
    diaVencimientoMes: z.coerce.number().int('Día de vencimiento debe ser entero').min(1, 'Mínimo día 1').max(31, 'Máximo día 31'),
    moneda: z.enum(['HNL', 'USD'], { message: 'Moneda debe ser HNL o USD' }),
    costoReconexion: montoSchema,
    costoPegue: montoSchema,
    multaInasistencia: montoSchema,
    costoReposicionTalonario: montoSchema,
  }),
);

export const updateConfiguracionJuntaSchema = z.preprocess(
  (val: any) => {
    if (typeof val === 'object' && val !== null) {
      const res: Record<string, any> = {};
      if (val.mesesSuspension !== undefined || val.mesesMora !== undefined) {
        res.mesesSuspension = val.mesesSuspension ?? val.mesesMora;
      }
      if (val.diaVencimientoMes !== undefined || val.diaVencimiento !== undefined) {
        res.diaVencimientoMes = val.diaVencimientoMes ?? val.diaVencimiento;
      }
      if (val.moneda !== undefined) res.moneda = val.moneda;
      if (val.costoReconexion !== undefined) res.costoReconexion = val.costoReconexion;
      if (val.costoPegue !== undefined) res.costoPegue = val.costoPegue;
      if (val.multaInasistencia !== undefined) res.multaInasistencia = val.multaInasistencia;
      if (val.costoReposicionTalonario !== undefined || val.reposicionTalonario !== undefined) {
        res.costoReposicionTalonario = val.costoReposicionTalonario ?? val.reposicionTalonario;
      }
      return res;
    }
    return val;
  },
  z.object({
    mesesSuspension: z.coerce.number().int().min(1).max(24).optional(),
    diaVencimientoMes: z.coerce.number().int().min(1).max(31).optional(),
    moneda: z.enum(['HNL', 'USD']).optional(),
    costoReconexion: montoSchema.optional(),
    costoPegue: montoSchema.optional(),
    multaInasistencia: montoSchema.optional(),
    costoReposicionTalonario: montoSchema.optional(),
  }),
);

export type ConfiguracionJuntaInput = z.infer<typeof configuracionJuntaSchema>;
export type UpdateConfiguracionJuntaInput = z.infer<typeof updateConfiguracionJuntaSchema>;
