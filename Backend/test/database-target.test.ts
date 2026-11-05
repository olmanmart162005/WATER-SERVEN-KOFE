import { describe, it, expect } from 'vitest';
import { databaseTarget, databaseUrl } from '../scripts/database-target.mjs';
describe('V22: conexiones por entorno', () => {
  const env = { DATABASE_URL_DEV: 'postgresql://dev:private@localhost/development', DATABASE_URL_PROD: 'postgresql://prod:private@localhost/production', DATABASE_URL_DIRECT_DEV: 'postgresql://dev:private@localhost/direct_dev', DATABASE_URL_DIRECT_PROD: 'postgresql://prod:private@localhost/direct_prod' };
  it('desarrollo y test seleccionan solo DEV', () => {
    expect(databaseUrl(env)).toBe(env.DATABASE_URL_DEV);
    expect(databaseUrl({ ...env, NODE_ENV: 'test' }, true)).toBe(env.DATABASE_URL_DIRECT_DEV);
  });
  it('producción selecciona solo PROD', () => {
    expect(databaseUrl({ ...env, NODE_ENV: 'production' })).toBe(env.DATABASE_URL_PROD);
    expect(databaseUrl({ ...env, NODE_ENV: 'production' }, true)).toBe(env.DATABASE_URL_DIRECT_PROD);
  });
  it('no sustituye destinos ausentes ni acepta variables anteriores', () => {
    expect(() => databaseUrl({ DATABASE_URL_PROD: env.DATABASE_URL_PROD })).toThrow('Falta DATABASE_URL_DEV');
    expect(() => databaseUrl({ DATABASE_URL_DEV: env.DATABASE_URL_DEV, NODE_ENV: 'production' })).toThrow('Falta DATABASE_URL_PROD');
    expect(() => databaseUrl({ DATABASE_URL: env.DATABASE_URL_DEV })).toThrow('Falta DATABASE_URL_DEV');
    expect(databaseUrl({}, false, false)).toBeUndefined();
    expect(databaseTarget({}).environment).toBe('development');
  });
  it('rechaza configuración inválida sin mostrar secretos', () => {
    expect(() => databaseUrl({ DATABASE_URL_DEV: 'https://secret.invalid/db' })).toThrow('DATABASE_URL_DEV debe ser');
    expect(() => databaseUrl({ NODE_ENV: 'otro' })).toThrow('NODE_ENV inválido');
  });
});
