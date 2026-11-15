import { expect, it } from 'vitest';
import { conciliacionQuery, dinero, montoEntrada, saldoBody, saldosQuery, trimestralQuery } from '../src/modules/finanzas/finanzas.schema.js';

it('montoEntrada acepta negativos y hasta 2 decimales', () => {
  for (const v of ['0', '-0.5', '150.25', '-150.50', '999999999999.99']) expect(montoEntrada.safeParse(v).success, v).toBe(true);
  for (const v of ['1.234', 'abc', '', '1e3', '1000000000000.00', '-', '.5']) expect(montoEntrada.safeParse(v).success, v).toBe(false);
});

it('trimestralQuery: año opcional entre 2000 y 2100, idempotente', () => {
  expect(trimestralQuery.parse({})).toEqual({});
  expect(trimestralQuery.parse({ anio: '2025' })).toEqual({ anio: 2025 });
  expect(trimestralQuery.parse(trimestralQuery.parse({ anio: '2025' }))).toEqual({ anio: 2025 });
  for (const anio of ['1999', '2101', '20.5', 'x']) expect(trimestralQuery.safeParse({ anio }).success, anio).toBe(false);
  expect(trimestralQuery.safeParse({ otro: 1 }).success).toBe(false);
});

it('saldosQuery: hasta no puede ser anterior a desde; el mismo día es válido', () => {
  expect(saldosQuery.safeParse({ desde: '2025-03-31', hasta: '2025-03-01' }).success).toBe(false);
  expect(saldosQuery.safeParse({ desde: '2025-03-31', hasta: '2025-03-31' }).success).toBe(true);
  expect(saldosQuery.parse({ cuentaId: '7' })).toEqual({ cuentaId: 7 });
  expect(saldosQuery.safeParse({ desde: '2025-02-30' }).success).toBe(false);
  expect(saldosQuery.safeParse({ otro: 1 }).success).toBe(false);
});

it('saldoBody estricto', () => {
  expect(saldoBody.safeParse({ cuentaId: 1, fechaCorte: '2025-03-31', saldo: '-10.00' }).success).toBe(true);
  expect(saldoBody.safeParse({ cuentaId: 1, fechaCorte: '2025-03-31', saldo: 10 }).success).toBe(false);
  expect(saldoBody.safeParse({ cuentaId: '1', fechaCorte: '2025-03-31', saldo: '1' }).success).toBe(false);
  expect(saldoBody.safeParse({ cuentaId: 1, fechaCorte: '2025-03-31', saldo: '1', extra: 1 }).success).toBe(false);
});

it('conciliacionQuery y dinero', () => {
  expect(conciliacionQuery.parse({})).toEqual({});
  expect(conciliacionQuery.safeParse({ fechaCorte: '31/03/2025' }).success).toBe(false);
  expect(dinero.safeParse('-30.00').success).toBe(true);
  for (const v of ['30', '30.0', '30.000']) expect(dinero.safeParse(v).success, v).toBe(false);
});
