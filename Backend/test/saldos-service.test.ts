import { expect, it, vi } from 'vitest';
import { SaldosService, traducirErrorSaldo, type CuentaBloqueada, type SaldosRepository } from '../src/modules/finanzas/saldos.service.js';

const HOY = '2026-11-12';
const body = (fechaCorte = '2026-11-01') => ({ cuentaId: 5, fechaCorte, saldo: '10.00' });
function fake(cuenta: CuentaBloqueada | null = { cuentaId: 5, estado: 'activo' }, overrides: Partial<SaldosRepository> = {}): SaldosRepository {
  return {
    hoy: vi.fn(async () => HOY),
    bloquearCuenta: vi.fn(async () => cuenta),
    existeCuenta: vi.fn(async () => cuenta !== null),
    crear: vi.fn(async b => ({ saldoId: 1, cuentaId: b.cuentaId, cuentaAlias: null, fechaCorte: b.fechaCorte, saldo: '10.00', usuarioId: 2 })),
    listar: vi.fn(async () => []),
    conciliar: vi.fn(async () => []),
    ...overrides,
  };
}

it('fecha futura → 400 sin tocar la cuenta', async () => {
  const repo = fake();
  await expect(new SaldosService(repo).registrar(1, body('2026-11-13'), 2))
    .rejects.toMatchObject({ code: 'BAD_REQUEST', message: 'La fecha de corte no puede ser futura' });
  expect(repo.bloquearCuenta).not.toHaveBeenCalled();
});

it('fecha igual a hoy se acepta', async () => {
  const repo = fake();
  await new SaldosService(repo).registrar(1, body(HOY), 2);
  expect(repo.bloquearCuenta).toHaveBeenCalledWith(1, 5);
  expect(repo.crear).toHaveBeenCalledWith(body(HOY), 2);
});

it('cuenta ajena → 404; inactiva → 409', async () => {
  await expect(new SaldosService(fake(null)).registrar(1, body(), 2))
    .rejects.toMatchObject({ code: 'NOT_FOUND', message: 'La cuenta no existe en esta junta' });
  const repo = fake({ cuentaId: 5, estado: 'inactivo' });
  await expect(new SaldosService(repo).registrar(1, body(), 2)).rejects.toMatchObject({ code: 'CONFLICT', message: 'La cuenta está inactiva' });
  expect(repo.crear).not.toHaveBeenCalled();
});

it('unique_violation del índice → 409 específico; otro error se relanza', async () => {
  const dup = Object.assign(new Error('duplicate'), { code: '23505', constraint: 'saldos_bancarios_cuenta_id_fecha_corte_key' });
  expect(() => traducirErrorSaldo(dup)).toThrow('Ya existe un saldo de corte para esa cuenta y fecha');
  const otro = Object.assign(new Error('otra'), { code: '23505', constraint: 'otro_indice' });
  expect(() => traducirErrorSaldo(otro)).toThrow(otro);
  const repo = fake(undefined, { crear: vi.fn(async () => { throw dup; }) });
  await expect(new SaldosService(repo).registrar(1, body(), 2)).rejects.toMatchObject({ code: 'CONFLICT' });
});

it('listar: cuentaId ajeno → 404 sin bloquear; sin cuentaId no consulta la cuenta', async () => {
  const repo = fake(null);
  await expect(new SaldosService(repo).listar(1, { cuentaId: 9 })).rejects.toMatchObject({ code: 'NOT_FOUND' });
  expect(repo.bloquearCuenta).not.toHaveBeenCalled();
  const ok = fake();
  await new SaldosService(ok).listar(1, {});
  expect(ok.existeCuenta).not.toHaveBeenCalled();
  expect(ok.listar).toHaveBeenCalledWith(1, {});
});

it('conciliar: fecha futura → 400 sin consultar; hoy se acepta; sin fecha → null', async () => {
  const repo = fake();
  const s = new SaldosService(repo);
  await expect(s.conciliar(1, '2026-11-13')).rejects.toMatchObject({ code: 'BAD_REQUEST', message: 'La fecha de corte no puede ser futura' });
  expect(repo.conciliar).not.toHaveBeenCalled();
  await s.conciliar(1, HOY);
  expect(repo.conciliar).toHaveBeenLastCalledWith(1, HOY);
  await s.conciliar(1);
  expect(repo.conciliar).toHaveBeenLastCalledWith(1, null);
});
