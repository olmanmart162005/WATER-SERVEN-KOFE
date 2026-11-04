import { z } from 'zod';

export const createJuntaSchema = z.object({
  nombre: z.string().trim().min(1, 'El nombre es obligatorio').max(150),
  municipio: z.string().trim().max(80).nullable().optional(),
  departamento: z.string().trim().max(80).nullable().optional(),
  direccion: z.string().trim().max(250).nullable().optional(),
  personeriaJuridica: z.string().trim().max(100).nullable().optional(),
  telefono: z.string().trim().max(20).nullable().optional(),
  correo: z.string().trim().email('Correo electrónico inválido').max(120).nullable().optional().or(z.literal('')),
  logoUrl: z.string().trim().max(300).nullable().optional(),
  activa: z.boolean().optional(),
});

export const updateJuntaSchema = createJuntaSchema.partial();

export const estadoJuntaSchema = z.object({
  activa: z.boolean({ message: 'Debe especificar el estado de la junta' }),
});

export const juntaParamsSchema = z.object({
  juntaId: z.union([z.number().int().positive(), z.string().regex(/^\d+$/).transform(Number)]),
});

export type CreateJuntaInput = z.infer<typeof createJuntaSchema>;
export type UpdateJuntaInput = z.infer<typeof updateJuntaSchema>;
export type EstadoJuntaInput = z.infer<typeof estadoJuntaSchema>;
export type JuntaParams = z.infer<typeof juntaParamsSchema>;
