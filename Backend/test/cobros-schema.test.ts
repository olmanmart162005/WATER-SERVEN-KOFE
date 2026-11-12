import { expect, it } from 'vitest';
import { dinero, maskDni, morososQuery, suspenderBody, suspensionesQuery } from '../src/modules/cobros/cobros.schema.js';

it('maskDni deja solo los 4 últimos caracteres', () => {
  expect(maskDni('0801199012345')).toBe('*********2345');
  expect(maskDni('0801-1990-12345')).toBe('***********2345');
  expect(maskDni('1234')).toBe('****');
  expect(maskDni('12')).toBe('**');
  expect(maskDni(null)).toBeNull();
});

it('paginación por defecto y límites', () => {
  expect(morososQuery.parse({})).toMatchObject({ limit: 50, offset: 0 });
  for (const q of [{ limit: '0' }, { limit: '101' }, { offset: '-1' }, { limit: '1.5' }, { campo: 'x' }]) {
    expect(morososQuery.safeParse(q).success, JSON.stringify(q)).toBe(false);
  }
  expect(morososQuery.parse({ candidataSuspension: 'true' }).candidataSuspension).toBe(true);
  expect(morososQuery.parse({ candidataSuspension: 'false' }).candidataSuspension).toBe(false);
  expect(morososQuery.safeParse({ candidataSuspension: 'si' }).success).toBe(false);
  expect(suspensionesQuery.parse({ abiertas: 'false', conexionId: '7' })).toMatchObject({ abiertas: false, conexionId: 7, limit: 50, offset: 0 });
});

it('forzar exige motivo con texto', () => {
  expect(suspenderBody.safeParse({ forzar: true }).success).toBe(false);
  expect(suspenderBody.safeParse({ forzar: true, motivo: '   ' }).success).toBe(false);
  expect(suspenderBody.safeParse({ forzar: true, motivo: 'Fuga reportada' }).success).toBe(true);
  expect(suspenderBody.safeParse({}).success).toBe(true);
  expect(suspenderBody.safeParse({ motivo: 'x'.repeat(201) }).success).toBe(false);
  expect(suspenderBody.safeParse({ motivo: 'ok', extra: 1 }).success).toBe(false);
});

it('dinero exige dos decimales', () => {
  expect(dinero.safeParse('150.00').success).toBe(true);
  expect(dinero.safeParse('-3.50').success).toBe(true);
  for (const v of ['150', '150.0', '150.000']) expect(dinero.safeParse(v).success, v).toBe(false);
});
