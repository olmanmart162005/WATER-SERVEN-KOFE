import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config/env.js';

describe('loadConfig', () => {
  it('usa los valores por defecto', () => {
    expect(loadConfig({})).toEqual({
      nodeEnv: 'development',
      host: '0.0.0.0',
      port: 3000,
      corsOrigins: ['http://localhost:5173'],
      bodyLimit: 1048576,
      exposeErrors: false,
    });
  });

  it('separa CORS_ORIGINS por comas y quita espacios', () => {
    expect(loadConfig({ CORS_ORIGINS: 'http://a.com, http://b.com' }).corsOrigins).toEqual([
      'http://a.com',
      'http://b.com',
    ]);
  });

  it('rechaza un PORT no numérico', () => {
    expect(() => loadConfig({ PORT: 'abc' })).toThrow(/PORT/);
  });

  it('rechaza un origen CORS que no es URL', () => {
    expect(() => loadConfig({ CORS_ORIGINS: 'no-es-url' })).toThrow(/CORS_ORIGINS/);
  });
});
