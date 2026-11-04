import { z } from 'zod';

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const nombreSchema = z.string().trim().min(1, 'El nombre es obligatorio');
const idSchema = z.union([z.number().int().positive(), z.string().regex(/^\d+$/).transform(Number)]);
const montoValueSchema = z.union([
  z.number().nonnegative('El monto mensual debe ser mayor o igual a 0'),
  z.string().regex(/^\d+(\.\d{1,2})?$/, 'Debe ser un monto numérico válido').transform(Number),
]);

// ========================
// SECTORES
// ========================
export const sectorSchema = z.object({
  juntaId: idSchema.optional(),
  nombre: nombreSchema.max(80, 'El nombre del sector no puede exceder 80 caracteres'),
  activo: z.boolean().optional(),
});

export const updateSectorSchema = z.object({
  nombre: nombreSchema.max(80).optional(),
  activo: z.boolean().optional(),
});

// ========================
// CALLES
// ========================
export const calleSchema = z.object({
  juntaId: idSchema.optional(),
  sectorId: idSchema.nullable().optional(),
  nombre: nombreSchema.max(80, 'El nombre de la calle no puede exceder 80 caracteres'),
  activa: z.boolean().optional(),
});

export const updateCalleSchema = z.object({
  sectorId: idSchema.nullable().optional(),
  nombre: nombreSchema.max(80).optional(),
  activa: z.boolean().optional(),
});

// ========================
// TIPOS DE TARIFA
// ========================
export const tipoTarifaSchema = z.object({
  juntaId: idSchema.optional(),
  nombre: nombreSchema.max(60, 'El nombre del tipo de tarifa no puede exceder 60 caracteres'),
  descripcion: z.string().trim().max(200, 'La descripción no puede exceder 200 caracteres').nullable().optional(),
  activo: z.boolean().optional(),
});

export const updateTipoTarifaSchema = z.object({
  nombre: nombreSchema.max(60).optional(),
  descripcion: z.string().trim().max(200).nullable().optional(),
  activo: z.boolean().optional(),
});

// ========================
// TARIFAS CON VIGENCIA
// ========================
export const tarifaSchema = z.preprocess(
  (val: any) => {
    if (typeof val === 'object' && val !== null) {
      return {
        juntaId: val.juntaId,
        tipoTarifaId: val.tipoTarifaId ?? val.tipoId,
        montoMensual: val.montoMensual ?? val.monto,
        vigenteDesde: val.vigenteDesde ?? val.desde,
        vigenteHasta: val.vigenteHasta ?? val.hasta ?? null,
      };
    }
    return val;
  },
  z.object({
    juntaId: idSchema.optional(),
    tipoTarifaId: idSchema,
    montoMensual: montoValueSchema,
    vigenteDesde: z.string().regex(dateRegex, 'Formato de fecha vigenteDesde debe ser AAAA-MM-DD'),
    vigenteHasta: z.string().regex(dateRegex, 'Formato de fecha vigenteHasta debe ser AAAA-MM-DD').nullable().optional(),
  }).refine(
    (data) => !data.vigenteHasta || data.vigenteHasta >= data.vigenteDesde,
    {
      message: 'La fecha final no puede ser anterior a la inicial',
      path: ['vigenteHasta'],
    },
  ),
);

export const updateTarifaSchema = z.preprocess(
  (val: any) => {
    if (typeof val === 'object' && val !== null) {
      const res: Record<string, any> = {};
      if (val.tipoTarifaId !== undefined || val.tipoId !== undefined) {
        res.tipoTarifaId = val.tipoTarifaId ?? val.tipoId;
      }
      if (val.montoMensual !== undefined || val.monto !== undefined) {
        res.montoMensual = val.montoMensual ?? val.monto;
      }
      if (val.vigenteDesde !== undefined || val.desde !== undefined) {
        res.vigenteDesde = val.vigenteDesde ?? val.desde;
      }
      if (val.vigenteHasta !== undefined || val.hasta !== undefined) {
        res.vigenteHasta = val.vigenteHasta ?? val.hasta;
      }
      return res;
    }
    return val;
  },
  z.object({
    tipoTarifaId: idSchema.optional(),
    montoMensual: montoValueSchema.optional(),
    vigenteDesde: z.string().regex(dateRegex, 'Formato de fecha vigenteDesde debe ser AAAA-MM-DD').optional(),
    vigenteHasta: z.string().regex(dateRegex, 'Formato de fecha vigenteHasta debe ser AAAA-MM-DD').nullable().optional(),
  }).refine(
    (data) => {
      if (data.vigenteDesde && data.vigenteHasta) {
        return data.vigenteHasta >= data.vigenteDesde;
      }
      return true;
    },
    {
      message: 'La fecha final no puede ser anterior a la inicial',
      path: ['vigenteHasta'],
    },
  ),
);

// ========================
// ESTADO Y PARÁMETROS
// ========================
export const estadoCatalogoSchema = z.preprocess(
  (val: any) => {
    if (typeof val === 'object' && val !== null) {
      const activeVal = val.activo ?? val.activa;
      return { activo: activeVal };
    }
    return val;
  },
  z.object({
    activo: z.boolean({ message: 'Debe especificar el estado booleano (activo/activa)' }),
  }),
);

export type SectorInput = z.infer<typeof sectorSchema>;
export type UpdateSectorInput = z.infer<typeof updateSectorSchema>;
export type CalleInput = z.infer<typeof calleSchema>;
export type UpdateCalleInput = z.infer<typeof updateCalleSchema>;
export type TipoTarifaInput = z.infer<typeof tipoTarifaSchema>;
export type UpdateTipoTarifaInput = z.infer<typeof updateTipoTarifaSchema>;
export type TarifaInput = z.infer<typeof tarifaSchema>;
export type UpdateTarifaInput = z.infer<typeof updateTarifaSchema>;
export type EstadoCatalogoInput = z.infer<typeof estadoCatalogoSchema>;
