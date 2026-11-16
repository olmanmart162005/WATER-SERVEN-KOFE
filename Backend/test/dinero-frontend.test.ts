import { expect, it } from 'vitest';
const dinero = await import(new URL('../../Frontend/src/lib/modulos/formato.ts', import.meta.url).href);
it('dinero Frontend conserva centavos por encima del límite seguro de Number', () => {
  expect(dinero.centavosATexto(dinero.sumarDinero(['90071992547409.92', '0.01']))).toBe('90071992547409.93');
  expect(dinero.centavosATexto(dinero.sumarDinero(['-12.34', '12.33']))).toBe('-0.01');
  expect(dinero.centavosATexto(dinero.sumarDinero([]))).toBe('0.00');
});
it('entrada monetaria y presentación conservan texto decimal sin redondeos binarios', () => {
  expect(dinero.aDinero('001,500.5')).toBe('1500.50');
  expect(dinero.aDinero('0.001')).toBeNull();
  expect(dinero.lempiras('-90071992547409.93')).toBe('-L 90,071,992,547,409.93');
});
