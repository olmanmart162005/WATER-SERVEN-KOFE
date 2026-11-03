import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { buildTestApp } from './helpers.js';

const FRONTEND = 'http://localhost:5173';
let app: FastifyInstance;

afterEach(async () => {
  await app?.close();
});

describe('CORS', () => {
  it('permite el origen configurado con credenciales', async () => {
    app = await buildTestApp({ corsOrigins: [FRONTEND] });
    const res = await app.inject({ method: 'GET', url: '/health', headers: { origin: FRONTEND } });
    expect(res.headers['access-control-allow-origin']).toBe(FRONTEND);
    expect(res.headers['access-control-allow-credentials']).toBe('true');
  });

  it('no permite un origen desconocido', async () => {
    app = await buildTestApp({ corsOrigins: [FRONTEND] });
    const res = await app.inject({
      method: 'GET',
      url: '/health',
      headers: { origin: 'http://malicioso.com' },
    });
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('responde el preflight con Authorization permitido', async () => {
    app = await buildTestApp({ corsOrigins: [FRONTEND] });
    const res = await app.inject({
      method: 'OPTIONS',
      url: '/health',
      headers: {
        origin: FRONTEND,
        'access-control-request-method': 'POST',
        'access-control-request-headers': 'authorization,content-type',
      },
    });
    expect(res.statusCode).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe(FRONTEND);
    expect(String(res.headers['access-control-allow-headers'])).toContain('Authorization');
  });
});
