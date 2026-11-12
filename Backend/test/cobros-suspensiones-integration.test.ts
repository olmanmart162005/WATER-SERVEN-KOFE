import { PGlite } from '@electric-sql/pglite';
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import type { FastifyInstance, HTTPMethods } from 'fastify';
import { initializeDevelopmentFixture, seedDevelopmentFixture } from '../scripts/development-fixture.js';
import { LocalSecurityPool } from '../scripts/local-security-db.js';
import { buildApp } from '../src/app.js';
import { SecurityRepository } from '../src/security/repository.js';
import { SecurityService } from '../src/security/service.js';
import { hashPassword } from '../src/security/crypto.js';
import { testConfig } from './helpers.js';
import { pagarDeuda, seedConexion } from './cobros-fixture.js';

let db: PGlite, app: FastifyInstance, hash: string;
const password = 'Temporal.segura.2026!';
beforeAll(async () => {
  db = new PGlite({ extensions: { btree_gist } }); await initializeDevelopmentFixture(db); hash = await hashPassword(password);
  const service = await SecurityService.create(new SecurityRepository(new LocalSecurityPool(db)), 'testing-secret-with-at-least-thirty-two-bytes', { async sendReset() {} });
  app = await buildApp(testConfig(), { security: { service, secureCookie: false, sameSite: 'lax', allowedOrigins: ['http://localhost:5173'], rateLimitMax: 1000 } });
  await app.ready();
}, 60000);
beforeEach(async () => { await db.exec('TRUNCATE public.usuarios,public.juntas,public.roles RESTART IDENTITY CASCADE'); await seedDevelopmentFixture(db, hash); });
afterAll(async () => { await app?.close(); await db?.close(); });

async function token(user = 'demo.admin_a') {
  const r = await app.inject({ method: 'POST', url: '/auth/login', payload: { login: user, password } });
  expect(r.statusCode, r.body).toBe(200); return r.json().accessToken as string;
}
async function req(method: HTTPMethods, url: string, access: string, payload?: object, status = 200) {
  const response = await app.inject({ method, url, headers: { authorization: `Bearer ${access}` }, ...(payload ? { payload } : {}) });
  expect(response.statusCode, response.body).toBe(status); return response;
}

it('morosos: aislamiento, resumen sin filtros, DNI enmascarado y paginación', async () => {
  const a = await token();
  await seedConexion(db, { juntaId: 1, codigo: 'A-1', mesesVencidos: 3, dni: '0801199012345' });
  await seedConexion(db, { juntaId: 1, codigo: 'A-2', mesesVencidos: 1, dni: null });
  await seedConexion(db, { juntaId: 2, codigo: 'B-1', mesesVencidos: 5 });
  const r = (await req('GET', '/juntas/1/morosos', a)).json();
  expect(r.total).toBe(2);
  expect(r.items.map((i: { codigo: string }) => i.codigo)).toEqual(['A-1', 'A-2']);
  expect(r.items[0]).toMatchObject({ dni: '*********2345', deudaTotal: '300.00', deudaOtros: '0.00', mesesAdeudados: 3, umbralMeses: 3, candidataSuspension: true, sector: 'Centro', calle: null });
  expect(r.items[1].dni).toBeNull();
  expect(r.resumen).toEqual({ conexiones: 2, deudaTotal: '400.00', candidatas: 1 });
  const filtrado = (await req('GET', '/juntas/1/morosos?candidataSuspension=true', a)).json();
  expect(filtrado.total).toBe(1);
  expect(filtrado.resumen).toEqual(r.resumen);
  expect((await req('GET', '/juntas/1/morosos?q=a-2', a)).json().items.map((i: { codigo: string }) => i.codigo)).toEqual(['A-2']);
  expect((await req('GET', '/juntas/1/morosos?limit=1', a)).json()).toMatchObject({ total: 2, items: [{ codigo: 'A-1' }] });
  expect((await req('GET', '/juntas/1/morosos?offset=10', a)).json()).toMatchObject({ items: [], total: 2 });
  expect((await req('GET', '/juntas/1/morosos?q=%25', a)).json().total).toBe(0);
  expect((await req('GET', '/juntas/1/morosos?q=_', a)).json().total).toBe(0);
});

it('morosos: filtro por sector de la junta; sector ajeno → 404', async () => {
  const a = await token();
  const norte = await seedConexion(db, { juntaId: 1, sector: 'Norte', codigo: 'A-1', mesesVencidos: 2 });
  await seedConexion(db, { juntaId: 1, sector: 'Sur', codigo: 'A-2', mesesVencidos: 2 });
  const ajeno = await seedConexion(db, { juntaId: 2, sector: 'Otro', codigo: 'B-1', mesesVencidos: 2 });
  expect((await req('GET', `/juntas/1/morosos?sectorId=${norte.sectorId}`, a)).json()).toMatchObject({ total: 1, items: [{ codigo: 'A-1' }] });
  await req('GET', `/juntas/1/morosos?sectorId=${ajeno.sectorId}`, a, undefined, 404);
});

it('morosos: negativas', async () => {
  expect((await app.inject('/juntas/1/morosos')).statusCode).toBe(401);
  await req('GET', '/juntas/1/morosos', await token('demo.tesorero'), undefined, 403);
  const a = await token();
  await req('GET', '/juntas/2/morosos', a, undefined, 403);
  await req('GET', '/juntas/1/morosos?limit=500', a, undefined, 400);
  await req('GET', '/juntas/1/morosos?otro=1', a, undefined, 400);
});

it('suspender: feliz, bitácora única, historial y conflicto al repetir', async () => {
  const a = await token();
  const { conexionId } = await seedConexion(db, { juntaId: 1, codigo: 'A-1', mesesVencidos: 3 });
  const s = (await req('POST', `/juntas/1/conexiones/${conexionId}/suspension`, a, {}, 201)).json();
  expect(s).toEqual({ suspensionId: expect.any(Number) });
  expect((await db.query('SELECT estado FROM conexiones WHERE conexion_id=$1', [conexionId])).rows[0]).toEqual({ estado: 'suspendida' });
  expect((await db.query("SELECT count(*)::int AS n FROM bitacora WHERE accion='CONEXION_SUSPENDIDA'")).rows[0]).toEqual({ n: 1 });
  const repetida = await req('POST', `/juntas/1/conexiones/${conexionId}/suspension`, a, {}, 409);
  expect(repetida.json().error.message).toBe('Solo se suspende una conexión activa');
  const h = (await req('GET', '/juntas/1/suspensiones?abiertas=true', a)).json();
  expect(h).toMatchObject({ total: 1, items: [{ suspensionId: s.suspensionId, conexionId, conexionCodigo: 'A-1', mesesAdeudados: 3, fechaReconexion: null, usuarioId: 2, usuarioReconexionId: null, cargoReconexionId: null, motivo: 'Mora de 3 meses' }] });
  expect(h.items[0].fechaSuspension).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect((await req('GET', '/juntas/1/suspensiones?abiertas=false', a)).json()).toEqual({ items: [], total: 0 });
});

it('suspender bajo el umbral: 409 sin forzar, 400 forzado sin motivo, 201 forzado con motivo', async () => {
  const a = await token();
  const { conexionId } = await seedConexion(db, { juntaId: 1, codigo: 'A-1', mesesVencidos: 1 });
  expect((await req('POST', `/juntas/1/conexiones/${conexionId}/suspension`, a, {}, 409)).json().error.message).toBe('Debe 1 mes(es); la junta suspende desde 3');
  await req('POST', `/juntas/1/conexiones/${conexionId}/suspension`, a, { forzar: true }, 400);
  await req('POST', `/juntas/1/conexiones/${conexionId}/suspension`, a, { forzar: true, motivo: '   ' }, 400);
  await req('POST', `/juntas/1/conexiones/${conexionId}/suspension`, a, { forzar: true, motivo: 'Fuga reportada' }, 201);
  const fila = (await db.query<{ forzada: string; motivo: string }>(
    "SELECT b.detalle->>'forzada' AS forzada, s.motivo FROM bitacora b, suspensiones s WHERE b.accion='CONEXION_SUSPENDIDA' AND s.conexion_id=$1", [conexionId])).rows[0];
  expect(fila).toEqual({ forzada: 'true', motivo: 'Fuga reportada' });
});

it('suspender: negativas y aislamiento entre juntas', async () => {
  const { conexionId } = await seedConexion(db, { juntaId: 1, codigo: 'A-1', mesesVencidos: 3 });
  const ajena = await seedConexion(db, { juntaId: 2, codigo: 'B-1', mesesVencidos: 3 });
  expect((await app.inject({ method: 'POST', url: `/juntas/1/conexiones/${conexionId}/suspension`, payload: {} })).statusCode).toBe(401);
  await req('POST', `/juntas/1/conexiones/${conexionId}/suspension`, await token('demo.tesorero'), {}, 403);
  const a = await token();
  await req('POST', `/juntas/2/conexiones/${ajena.conexionId}/suspension`, a, {}, 403);
  expect((await req('POST', `/juntas/1/conexiones/${ajena.conexionId}/suspension`, a, {}, 404)).json().error.message).toBe('La conexión no existe en esta junta');
  expect((await db.query('SELECT estado FROM conexiones WHERE conexion_id=$1', [ajena.conexionId])).rows[0]).toEqual({ estado: 'activa' });
  await req('POST', `/juntas/2/conexiones/${ajena.conexionId}/suspension`, await token('demo.admin_b'), {}, 201);
  expect((await req('GET', `/juntas/1/suspensiones?conexionId=${ajena.conexionId}`, a)).json()).toEqual({ items: [], total: 0 });
  expect((await req('GET', '/juntas/1/suspensiones', a)).json().total).toBe(0);
  await req('POST', `/juntas/1/conexiones/${conexionId}/suspension`, a, { campo: 1 }, 400);
});

it('suspender concurrente: un 201 y un 409, una sola suspensión', async () => {
  const a = await token();
  const { conexionId } = await seedConexion(db, { juntaId: 1, codigo: 'A-1', mesesVencidos: 3 });
  const send = () => app.inject({ method: 'POST', url: `/juntas/1/conexiones/${conexionId}/suspension`, headers: { authorization: `Bearer ${a}` }, payload: {} });
  const codes = (await Promise.all([send(), send()])).map(r => r.statusCode).sort();
  expect(codes).toEqual([201, 409]);
  expect((await db.query('SELECT count(*)::int AS n FROM suspensiones WHERE conexion_id=$1', [conexionId])).rows[0]).toEqual({ n: 1 });
});

it('rollback: si falla la bitácora no queda nada suspendido', async () => {
  const a = await token();
  const { conexionId } = await seedConexion(db, { juntaId: 1, codigo: 'A-1', mesesVencidos: 3 });
  await db.exec("ALTER TABLE bitacora ADD CONSTRAINT t_falla CHECK (accion <> 'CONEXION_SUSPENDIDA') NOT VALID");
  try {
    const r = await req('POST', `/juntas/1/conexiones/${conexionId}/suspension`, a, {}, 400);
    expect(r.json().error.message).toBe('Los valores no cumplen las restricciones del registro');
    expect(r.body).not.toMatch(/t_falla|bitacora|violates/i);
  } finally {
    await db.exec('ALTER TABLE bitacora DROP CONSTRAINT t_falla');
  }
  expect((await db.query('SELECT estado FROM conexiones WHERE conexion_id=$1', [conexionId])).rows[0]).toEqual({ estado: 'activa' });
  expect((await db.query('SELECT count(*)::int AS n FROM suspensiones')).rows[0]).toEqual({ n: 0 });
});

it('reconexión en dos pasos con cargo único', async () => {
  const a = await token();
  await db.exec("UPDATE juntas SET costo_reconexion='150.00' WHERE junta_id=1");
  const { conexionId } = await seedConexion(db, { juntaId: 1, codigo: 'A-1', mesesVencidos: 3 });
  await req('POST', `/juntas/1/conexiones/${conexionId}/suspension`, a, {}, 201);
  const r1 = (await req('POST', `/juntas/1/conexiones/${conexionId}/reconexion`, a)).json();
  expect(r1).toEqual({ reconectada: false, mensualidadesAdeudadas: 3, deudaMensualidades: '300.00', cargoReconexionId: expect.any(Number), saldoReconexion: '150.00' });
  const r2 = (await req('POST', `/juntas/1/conexiones/${conexionId}/reconexion`, a)).json();
  expect(r2.cargoReconexionId).toBe(r1.cargoReconexionId);
  expect((await db.query("SELECT count(*)::int AS n FROM cargos WHERE tipo='reconexion'")).rows[0]).toEqual({ n: 1 });
  await pagarDeuda(db, conexionId);
  const r3 = (await req('POST', `/juntas/1/conexiones/${conexionId}/reconexion`, a)).json();
  expect(r3).toEqual({ reconectada: true, mensualidadesAdeudadas: 0, deudaMensualidades: '0.00', cargoReconexionId: r1.cargoReconexionId, saldoReconexion: '0.00' });
  expect((await db.query('SELECT estado FROM conexiones WHERE conexion_id=$1', [conexionId])).rows[0]).toEqual({ estado: 'activa' });
  expect((await db.query("SELECT count(*)::int AS n FROM bitacora WHERE accion='CONEXION_RECONECTADA'")).rows[0]).toEqual({ n: 1 });
  const cerradas = (await req('GET', '/juntas/1/suspensiones?abiertas=false', a)).json();
  expect(cerradas).toMatchObject({ total: 1, items: [{ usuarioReconexionId: 2, cargoReconexionId: r1.cargoReconexionId }] });
  expect(cerradas.items[0].fechaReconexion).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect((await req('POST', `/juntas/1/conexiones/${conexionId}/reconexion`, a, undefined, 409)).json().error.message).toBe('La conexión no está suspendida');
});

it('reconexión sin costo y sin deuda: reconecta sin cargo', async () => {
  const a = await token();
  await db.exec("UPDATE juntas SET costo_reconexion='0.00' WHERE junta_id=1");
  const { conexionId } = await seedConexion(db, { juntaId: 1, codigo: 'A-1', mesesVencidos: 0 });
  await req('POST', `/juntas/1/conexiones/${conexionId}/suspension`, a, { forzar: true, motivo: 'Solicitud del abonado' }, 201);
  expect((await req('POST', `/juntas/1/conexiones/${conexionId}/reconexion`, a)).json())
    .toEqual({ reconectada: true, mensualidadesAdeudadas: 0, deudaMensualidades: '0.00', cargoReconexionId: null, saldoReconexion: '0.00' });
  expect((await db.query("SELECT count(*)::int AS n FROM cargos WHERE tipo='reconexion'")).rows[0]).toEqual({ n: 0 });
});

it('reconexión: negativas', async () => {
  const { conexionId } = await seedConexion(db, { juntaId: 1, codigo: 'A-1', mesesVencidos: 3 });
  const ajena = await seedConexion(db, { juntaId: 2, codigo: 'B-1', mesesVencidos: 3 });
  expect((await app.inject({ method: 'POST', url: `/juntas/1/conexiones/${conexionId}/reconexion` })).statusCode).toBe(401);
  await req('POST', `/juntas/1/conexiones/${conexionId}/reconexion`, await token('demo.tesorero'), undefined, 403);
  const a = await token();
  await req('POST', `/juntas/1/conexiones/${ajena.conexionId}/reconexion`, a, undefined, 404);
  await req('POST', `/juntas/1/conexiones/${conexionId}/reconexion`, a, undefined, 409);
});

it('cobros: OpenAPI publica las 4 rutas protegidas y una ruta inexistente conserva "Ruta no encontrada:"', async () => {
  const spec = (await app.inject('/docs/json')).json();
  expect(spec.paths['/juntas/{juntaId}/morosos'].get.security).toEqual([{ bearerAuth: [] }]);
  expect(spec.paths['/juntas/{juntaId}/suspensiones'].get.tags).toEqual(['Cobros']);
  expect(spec.paths['/juntas/{juntaId}/conexiones/{conexionId}/suspension'].post.responses['201']).toBeDefined();
  expect(spec.paths['/juntas/{juntaId}/conexiones/{conexionId}/reconexion'].post.responses['200']).toBeDefined();
  expect(spec.paths['/juntas/{juntaId}/conexiones/{conexionId}/reconexion'].post.parameters.map((p: { name: string }) => p.name).sort()).toEqual(['conexionId', 'juntaId']);
  const r = await app.inject('/juntas/1/no-existe');
  expect(r.statusCode).toBe(404);
  expect(r.json().error.message.startsWith('Ruta no encontrada:')).toBe(true);
  const recurso = await req('POST', '/juntas/1/conexiones/999/suspension', await token(), {}, 404);
  expect(recurso.json().error.message.startsWith('Ruta no encontrada:')).toBe(false);
});

it('revisión: el cargo de reconexión creado sin reconectar queda en la bitácora una sola vez', async () => {
  const a = await token();
  await db.exec("UPDATE juntas SET costo_reconexion='150.00' WHERE junta_id=1");
  const { conexionId } = await seedConexion(db, { juntaId: 1, codigo: 'A-1', mesesVencidos: 3 });
  await req('POST', `/juntas/1/conexiones/${conexionId}/suspension`, a, {}, 201);
  const r1 = (await req('POST', `/juntas/1/conexiones/${conexionId}/reconexion`, a)).json();
  expect(r1.reconectada).toBe(false);
  await req('POST', `/juntas/1/conexiones/${conexionId}/reconexion`, a);
  const filas = (await db.query<{ registro: string; tabla: string; junta: number }>(
    "SELECT registro_id::text AS registro, tabla, junta_id AS junta FROM bitacora WHERE accion='CARGO_RECONEXION_CREADO'")).rows;
  expect(filas).toEqual([{ registro: String(r1.cargoReconexionId), tabla: 'cargos', junta: 1 }]);
});

it('revisión: q no permite adivinar el DNI por prefijo; solo coincide el DNI exacto', async () => {
  const a = await token();
  await seedConexion(db, { juntaId: 1, codigo: 'A-1', mesesVencidos: 3, dni: '0801199012345' });
  expect((await req('GET', '/juntas/1/morosos?q=0801', a)).json().total).toBe(0);
  expect((await req('GET', '/juntas/1/morosos?q=08011990', a)).json().total).toBe(0);
  expect((await req('GET', '/juntas/1/morosos?q=0801199012345', a)).json().total).toBe(1);
});

it('revisión: POST /suspension sin body equivale a {}', async () => {
  const a = await token();
  const { conexionId } = await seedConexion(db, { juntaId: 1, codigo: 'A-1', mesesVencidos: 3 });
  const r = await app.inject({ method: 'POST', url: `/juntas/1/conexiones/${conexionId}/suspension`, headers: { authorization: `Bearer ${a}` } });
  expect(r.statusCode, r.body).toBe(201);
});
