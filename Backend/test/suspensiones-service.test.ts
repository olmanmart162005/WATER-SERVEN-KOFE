import { expect, it, vi } from 'vitest';
import { SuspensionesService, traducirErrorSql, type ConexionBloqueada, type SuspensionesRepository } from '../src/modules/cobros/suspensiones.service.js';

function fake(conexion: (Omit<ConexionBloqueada, 'conexionId' | 'cargoReconexionId'> & { cargoReconexionId?: number | null }) | null,
  overrides: Partial<SuspensionesRepository> = {}): SuspensionesRepository {
  return {
    bloquearConexion: vi.fn(async (_j: number, conexionId: number) => conexion && { conexionId, cargoReconexionId: null, ...conexion }),
    suspender: vi.fn(async () => 41),
    reconectar: vi.fn(async () => ({ reconectada: true, mensualidadesAdeudadas: 0, deudaMensualidades: '0.00', cargoReconexionId: null, saldoReconexion: '0.00' })),
    historial: vi.fn(async () => ({ items: [], total: 0 })),
    ...overrides,
  };
}

it('rechaza bajo el umbral sin forzar', async () => {
  const repo = fake({ estado: 'activa', mesesAdeudados: 1, umbral: 3 });
  await expect(new SuspensionesService(repo).suspender(1, 9, 2, {}))
    .rejects.toMatchObject({ code: 'CONFLICT', message: 'Debe 1 mes(es); la junta suspende desde 3' });
  expect(repo.suspender).not.toHaveBeenCalled();
});

it('en el umbral suspende con el motivo por defecto del SP', async () => {
  const repo = fake({ estado: 'activa', mesesAdeudados: 3, umbral: 3 });
  expect(await new SuspensionesService(repo).suspender(1, 9, 2, {})).toEqual({ suspensionId: 41 });
  expect(repo.suspender).toHaveBeenCalledWith(9, 2, null, false);
});

it('forzado bajo el umbral llama al SP con forzar=true', async () => {
  const repo = fake({ estado: 'activa', mesesAdeudados: 0, umbral: 3 });
  await new SuspensionesService(repo).suspender(1, 9, 2, { forzar: true, motivo: 'Fuga' });
  expect(repo.suspender).toHaveBeenCalledWith(9, 2, 'Fuga', true);
});

it('conexión inexistente o de otra junta → 404', async () => {
  const s = new SuspensionesService(fake(null));
  await expect(s.suspender(1, 9, 2, {})).rejects.toMatchObject({ code: 'NOT_FOUND', message: 'La conexión no existe en esta junta' });
  await expect(s.reconectar(1, 9, 2)).rejects.toMatchObject({ code: 'NOT_FOUND' });
});

it('conexión no activa → 409', async () => {
  await expect(new SuspensionesService(fake({ estado: 'suspendida', mesesAdeudados: 5, umbral: 3 })).suspender(1, 9, 2, {}))
    .rejects.toMatchObject({ code: 'CONFLICT', message: 'Solo se suspende una conexión activa' });
});

it('P0001 se traduce sin texto interno', () => {
  const e = Object.assign(new Error('La conexion X no existe'), { code: 'P0001' });
  expect(() => traducirErrorSql(e)).toThrow('No se pudo completar la operación sobre la conexión');
});

it('unique_violation de ux_suspension_abierta → 409 específico; otros errores se relanzan', () => {
  const e = Object.assign(new Error('duplicate'), { code: '23505', constraint: 'ux_suspension_abierta' });
  expect(() => traducirErrorSql(e)).toThrow('La conexión ya tiene una suspensión abierta');
  const otro = Object.assign(new Error('check'), { code: '23514' });
  expect(() => traducirErrorSql(otro)).toThrow(otro);
});

it('el SP que falla en suspender se traduce', async () => {
  const repo = fake({ estado: 'activa', mesesAdeudados: 3, umbral: 3 }, {
    suspender: vi.fn(async () => { throw Object.assign(new Error('interno'), { code: 'P0001' }); }),
  });
  await expect(new SuspensionesService(repo).suspender(1, 9, 2, {})).rejects.toMatchObject({ code: 'CONFLICT', message: 'No se pudo completar la operación sobre la conexión' });
});

it('reconectar: conexión que no está suspendida → 409', async () => {
  const repo = fake({ estado: 'activa', mesesAdeudados: 0, umbral: 3 });
  await expect(new SuspensionesService(repo).reconectar(1, 9, 2)).rejects.toMatchObject({ code: 'CONFLICT', message: 'La conexión no está suspendida' });
  expect(repo.reconectar).not.toHaveBeenCalled();
});
