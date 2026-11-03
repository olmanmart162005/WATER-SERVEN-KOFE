import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import type { QueryResultRow } from 'pg';
import { buildApp } from '../src/app.js';
import { hashPassword, tokenHash } from '../src/security/crypto.js';
import { SecurityRepository, type SqlPool } from '../src/security/repository.js';
import { defaultSecuritySettings, SecurityService } from '../src/security/service.js';
import { testConfig } from './helpers.js';
import { getTableConfig } from 'drizzle-orm/pg-core';
import * as generatedSchema from '../src/db/generated/schema.js';

const password = 'Temporal.segura.2026!';
const nextPassword = 'Nueva.segura.2026!!';
const origin = 'http://localhost:5173';
let db: PGlite;
let app: FastifyInstance;
let service: SecurityService;
let now: Date;
let hash: string;
const mails: { email: string; token: string }[] = [];
let mailFails = false;
class EmbeddedPool implements SqlPool {
  private tail = Promise.resolve();
  async query<T extends QueryResultRow>(text: string, values?: unknown[]) { return db.query<T>(text, values); }
  async connect() {
    const previous = this.tail;
    let unlock!: () => void;
    this.tail = new Promise<void>((resolve) => { unlock = resolve; });
    await previous;
    return { query: this.query.bind(this), release: () => unlock() };
  }
}
const headers = (token: string) => ({ authorization: `Bearer ${token}`, origin });
async function login(username = 'admin') {
  const response = await app.inject({ method: 'POST', url: '/auth/login', payload: { login: username, password } });
  expect(response.statusCode, response.body).toBe(200);
  return { ...response.json(), cookie: response.headers['set-cookie']!.toString().split(';')[0]! } as {
    accessToken: string; cookie: string; user: { id: number; mustChangePassword: boolean };
  };
}
const refresh = (cookie: string, reqOrigin = origin) => app.inject({ method: 'POST', url: '/auth/refresh', headers: { origin: reqOrigin, cookie } });

beforeAll(async () => {
  db = new PGlite();
  const schema = await readFile(new URL('../src/db/generated/0000_eager_dragon_lord.sql', import.meta.url), 'utf8');
  // Drizzle protege el SQL introspectado con un comentario exterior. Solo el fixture local lo ejecuta.
  const start = schema.indexOf('/*');
  const end = schema.lastIndexOf('*/');
  if (start < 0 || end <= start) throw new Error('El snapshot SQL de pruebas cambió de formato');
  await db.exec(schema.slice(start + 2, end));
  await db.exec(await readFile(new URL('../database/proposals/001_security.sql', import.meta.url), 'utf8'));
  hash = await hashPassword(password);
  service = await SecurityService.create(new SecurityRepository(new EmbeddedPool()), 'testing-secret-with-at-least-thirty-two-bytes', {
    async sendReset(email, token) { if (mailFails) throw new Error('offline'); mails.push({ email, token }); },
  }, defaultSecuritySettings, () => now);
  app = await buildApp(testConfig(), { security: { service, secureCookie: true, sameSite: 'lax', allowedOrigins: [origin], rateLimitMax: 1000 } });
  await app.ready();
}, 60_000);

beforeEach(async () => {
  now = new Date();
  mails.length = 0;
  mailFails = false;
  await db.exec(`TRUNCATE public.usuarios,public.juntas,public.roles,public.permisos RESTART IDENTITY CASCADE;
    INSERT INTO public.juntas(junta_id,nombre,activa) VALUES(1,'Junta A',true),(2,'Junta B',true),(3,'Inactiva',false);
    INSERT INTO public.roles(rol_id,codigo,nombre) VALUES(1,'ADMIN','Administrador'),(2,'LECTOR','Lector'),(3,'FINANZAS','Finanzas');
    INSERT INTO public.permisos(permiso_id,codigo) VALUES(1,'usuarios.ver'),(2,'usuarios.crear'),(3,'usuarios.editar'),(4,'usuarios.asignar_roles'),(5,'roles.ver'),(6,'finanzas.editar');
    INSERT INTO public.rol_permiso(rol_id,permiso_id) SELECT 1,generate_series(1,5);
    INSERT INTO public.rol_permiso VALUES(2,1),(2,5),(3,6);
    INSERT INTO public.junta_roles_asignables VALUES(1,1),(1,2),(1,3),(2,1),(2,2),(3,1);`);
  for (const [id, username, superadmin, active] of [[1, 'root', true, true], [2, 'admin', false, true], [3, 'lector', false, true], [4, 'otra', false, true], [5, 'inactivo', false, false]] as const) {
    await db.query(`INSERT INTO public.usuarios(usuario_id,nombre_usuario,correo,nombre_completo,password_hash,es_superadmin,activo)
      VALUES($1,$2,$3,$2,$4,$5,$6)`, [id, username, `${username}@example.test`, hash, superadmin, active]);
  }
  await db.exec(`SELECT setval(pg_get_serial_sequence('usuarios','usuario_id'),5);
    SELECT setval(pg_get_serial_sequence('roles','rol_id'),3);
    SELECT setval(pg_get_serial_sequence('permisos','permiso_id'),6);
    INSERT INTO public.usuario_junta_rol(usuario_id,junta_id,rol_id) VALUES(2,1,1),(3,1,2),(3,2,2),(4,2,1);`);
});
afterAll(async () => { await app?.close(); await db?.close(); });

describe('seguridad sprint 1: PostgreSQL real embebido + HTTP', () => {
  it('V1: credenciales inexistentes, incorrectas e inactivas devuelven el mismo 401', async () => {
    const responses = [];
    for (const [username, pass] of [['nadie', password], ['admin', 'incorrecta'], ['inactivo', password]]) {
      responses.push(await app.inject({ method: 'POST', url: '/auth/login', payload: { login: username, password: pass } }));
    }
    expect(responses.map((r) => r.statusCode)).toEqual([401, 401, 401]);
    expect(new Set(responses.map((r) => r.body)).size).toBe(1);
  });
  it('V1,V9: login normalizado, cookie protegida y respuesta sin secretos', async () => {
    const response = await app.inject({ method: 'POST', url: '/auth/login', payload: { login: ' ADMIN@EXAMPLE.TEST ', password } });
    expect(response.statusCode).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.headers['set-cookie']).toMatch(/HttpOnly/);
    expect(response.headers['set-cookie']).toMatch(/Secure/);
    expect(response.headers['set-cookie']).toMatch(/SameSite=Lax/i);
    expect(response.body).not.toContain('passwordHash');
    expect(response.body).not.toContain('refreshToken');
    expect(response.json().juntas.map((j: { id: number }) => j.id)).toEqual([1]);
    const rows = await db.query<{ token_hash: string }>('SELECT token_hash FROM public.auth_refresh_tokens');
    expect(rows.rows[0]!.token_hash).toMatch(/^[0-9a-f]{64}$/);
  });
  it('V2: rechaza acceso anónimo y JWT alterado', async () => {
    expect((await app.inject('/auth/me')).statusCode).toBe(401);
    const session = await login();
    const parts = session.accessToken.split('.');
    parts[1] = Buffer.from(JSON.stringify({ sub: '1', sid: 'inventado' })).toString('base64url');
    expect((await app.inject({ url: '/auth/me', headers: headers(parts.join('.')) })).statusCode).toBe(401);
  });
  it('V2: JWT vencido falla y refresh activo permite continuar', async () => {
    const session = await login();
    now = new Date(now.getTime() + 900_000);
    expect((await app.inject({ url: '/auth/me', headers: headers(session.accessToken) })).statusCode).toBe(401);
    expect((await refresh(session.cookie)).statusCode).toBe(200);
  });
  it('V2: logout invalida inmediatamente el JWT anterior', async () => {
    const session = await login();
    expect((await app.inject({ method: 'POST', url: '/auth/logout', headers: headers(session.accessToken) })).statusCode).toBe(200);
    expect((await app.inject({ url: '/auth/me', headers: headers(session.accessToken) })).statusCode).toBe(401);
    expect((await refresh(session.cookie)).statusCode).toBe(401);
  });
  it('V3: refresh rota y reutilizar el anterior revoca la sesión y el nuevo JWT', async () => {
    const session = await login();
    const rotated = await refresh(session.cookie);
    expect(rotated.statusCode).toBe(200);
    expect(rotated.headers['set-cookie']).not.toEqual(session.cookie);
    expect((await refresh(session.cookie)).statusCode).toBe(401);
    expect((await app.inject({ url: '/auth/me', headers: headers(rotated.json().accessToken) })).statusCode).toBe(401);
    const revoked = await db.query<{ revocada_en: Date | null }>('SELECT revocada_en FROM public.auth_sesiones');
    expect(revoked.rows[0]!.revocada_en).not.toBeNull();
  });
  it('V3: un refresh inventado con sid conocido no revoca la sesión', async () => {
    const session = await login();
    const fake = session.cookie.slice(0, session.cookie.lastIndexOf('.') + 1) + 'a'.repeat(43);
    expect((await refresh(fake)).statusCode).toBe(401);
    expect((await app.inject({ url: '/auth/me', headers: headers(session.accessToken) })).statusCode).toBe(200);
  });
  it('V3: dos refresh simultáneos no emiten dos sesiones válidas', async () => {
    const session = await login();
    const responses = await Promise.all([refresh(session.cookie), refresh(session.cookie)]);
    expect(responses.map((r) => r.statusCode).sort()).toEqual([200, 401]);
    expect((await app.inject({ url: '/auth/me', headers: headers(responses.find((r) => r.statusCode === 200)!.json().accessToken) })).statusCode).toBe(401);
  });
  it('V2: límite de inactividad y vencimiento absoluto se respetan', async () => {
    const first = await login();
    now = new Date(now.getTime() + defaultSecuritySettings.idleSeconds * 1000);
    expect((await refresh(first.cookie)).statusCode).toBe(401);
    const second = await login();
    await db.query('UPDATE auth_sesiones SET ultimo_uso=$1', [new Date(now.getTime() + 28_800_000)]);
    now = new Date(now.getTime() + defaultSecuritySettings.sessionSeconds * 1000);
    expect((await refresh(second.cookie)).statusCode).toBe(401);
  });
  it('V4: usuario de A no consulta ni modifica B, aunque conozca IDs', async () => {
    const session = await login();
    expect((await app.inject({ url: '/juntas/1/usuarios', headers: headers(session.accessToken) })).statusCode).toBe(200);
    expect((await app.inject({ url: '/juntas/2/usuarios', headers: headers(session.accessToken) })).statusCode).toBe(403);
    expect((await app.inject({ method: 'PATCH', url: '/juntas/2/usuarios/4/membresia', headers: headers(session.accessToken), payload: { active: false } })).statusCode).toBe(403);
  });
  it('V4: membresía revocada y cuenta global desactivada surten efecto inmediato', async () => {
    const session = await login();
    await db.exec('UPDATE usuario_junta_rol SET activo=false WHERE usuario_id=2');
    expect((await app.inject({ url: '/juntas/1/usuarios', headers: headers(session.accessToken) })).statusCode).toBe(403);
    await db.exec('UPDATE usuarios SET activo=false WHERE usuario_id=2');
    expect((await app.inject({ url: '/auth/me', headers: headers(session.accessToken) })).statusCode).toBe(401);
  });
  it('V4: permisos retirados no permanecen en el JWT', async () => {
    const session = await login();
    await db.exec('DELETE FROM rol_permiso WHERE rol_id=1 AND permiso_id=1');
    expect((await app.inject({ url: '/juntas/1/usuarios', headers: headers(session.accessToken) })).statusCode).toBe(403);
  });
  it('V4,V5: baja local conserva acceso a la otra junta', async () => {
    const admin = await login();
    const reader = await login('lector');
    expect((await app.inject({ method: 'PATCH', url: '/juntas/1/usuarios/3/membresia', headers: headers(admin.accessToken), payload: { active: false } })).statusCode).toBe(200);
    expect((await app.inject({ url: '/juntas/1/usuarios', headers: headers(reader.accessToken) })).statusCode).toBe(403);
    expect((await app.inject({ url: '/juntas/2/usuarios', headers: headers(reader.accessToken) })).statusCode).toBe(200);
  });
  it('V5: admin no edita roles globales ni se autoasigna privilegios', async () => {
    const admin = await login();
    expect((await app.inject({ method: 'PUT', url: '/roles/1/permisos', headers: headers(admin.accessToken), payload: { permissionIds: [6] } })).statusCode).toBe(403);
    expect((await app.inject({ method: 'PUT', url: '/juntas/1/usuarios/2/roles', headers: headers(admin.accessToken), payload: { roleIds: [3] } })).statusCode).toBe(403);
    expect((await app.inject({ method: 'PUT', url: '/juntas/1/usuarios/3/roles', headers: headers(admin.accessToken), payload: { roleIds: [3] } })).statusCode).toBe(403);
  });
  it('V5: superadmin administra roles, permisos y whitelist', async () => {
    const root = await login('root');
    const role = await app.inject({ method: 'POST', url: '/roles', headers: headers(root.accessToken), payload: { code: 'NUEVO', name: 'Nuevo' } });
    expect(role.statusCode, role.body).toBe(201);
    expect((await app.inject({ method: 'PUT', url: `/roles/${role.json().id}/permisos`, headers: headers(root.accessToken), payload: { permissionIds: [1] } })).statusCode).toBe(200);
    expect((await app.inject({ method: 'PUT', url: '/juntas/1/roles', headers: headers(root.accessToken), payload: { roleIds: [1, 2, 3, role.json().id] } })).statusCode).toBe(200);
    expect((await app.inject({ url: '/permisos', headers: headers(root.accessToken) })).statusCode).toBe(200);
    expect((await app.inject({ url: '/roles', headers: headers(root.accessToken) })).statusCode).toBe(200);
  });
  it('V5,V8: crear usuario fuerza cambio inicial y rechaza campos de elevación', async () => {
    const admin = await login();
    const body = { username: 'nuevo', email: 'nuevo@example.test', name: 'Nuevo', password, roleIds: [2] };
    expect((await app.inject({ method: 'POST', url: '/juntas/1/usuarios', headers: headers(admin.accessToken), payload: { ...body, superadmin: true } })).statusCode).toBe(400);
    const created = await app.inject({ method: 'POST', url: '/juntas/1/usuarios', headers: headers(admin.accessToken), payload: body });
    expect(created.statusCode, created.body).toBe(201);
    expect(created.json().mustChangePassword).toBe(true);
    const session = await login('nuevo');
    expect((await app.inject({ url: '/auth/me', headers: headers(session.accessToken) })).statusCode).toBe(200);
    expect((await app.inject({ url: '/juntas/1/usuarios', headers: headers(session.accessToken) })).statusCode).toBe(403);
    expect((await app.inject({ method: 'POST', url: '/auth/change-password', headers: headers(session.accessToken), payload: { currentPassword: password, newPassword: nextPassword } })).statusCode).toBe(200);
    expect((await app.inject({ url: '/auth/me', headers: headers(session.accessToken) })).statusCode).toBe(401);
    const fresh = await app.inject({ method: 'POST', url: '/auth/login', payload: { login: 'nuevo', password: nextPassword } });
    expect(fresh.json().user.mustChangePassword).toBe(false);
    expect((await app.inject({ url: '/juntas/1/usuarios', headers: headers(fresh.json().accessToken) })).statusCode).toBe(200);
  });
  it('V6: recuperación uniforme; token de un uso, hash y revocación de sesiones', async () => {
    const session = await login();
    const known = await app.inject({ method: 'POST', url: '/auth/forgot-password', payload: { email: 'admin@example.test' } });
    const unknown = await app.inject({ method: 'POST', url: '/auth/forgot-password', payload: { email: 'nadie@example.test' } });
    expect(known.statusCode).toBe(202);
    expect(known.body).toBe(unknown.body);
    const ticket = mails[0]!;
    expect((await db.query<{ token_hash: string }>('SELECT token_hash FROM auth_recuperaciones')).rows[0]!.token_hash).toBe(tokenHash(ticket.token));
    const payload = { token: ticket.token, newPassword: nextPassword };
    expect((await app.inject({ method: 'POST', url: '/auth/reset-password', payload })).statusCode).toBe(200);
    expect((await app.inject({ method: 'POST', url: '/auth/reset-password', payload })).statusCode).toBe(400);
    expect((await app.inject({ url: '/auth/me', headers: headers(session.accessToken) })).statusCode).toBe(401);
  });
  it('V6: un nuevo enlace invalida el anterior y el vencimiento es inclusivo', async () => {
    await service.forgotPassword('admin@example.test');
    const first = mails[0]!;
    await service.forgotPassword('admin@example.test');
    await expect(service.resetPassword(first.token, nextPassword)).rejects.toMatchObject({ statusCode: 400 });
    now = new Date(now.getTime() + 900_000);
    await expect(service.resetPassword(mails[1]!.token, nextPassword)).rejects.toMatchObject({ statusCode: 400 });
  });
  it('V6: fallo de correo invalida el token y conserva la respuesta genérica', async () => {
    mailFails = true;
    const result = await app.inject({ method: 'POST', url: '/auth/forgot-password', payload: { email: 'admin@example.test' } });
    expect(result.statusCode).toBe(202);
    expect((await db.query<{ usado_en: Date | null }>('SELECT usado_en FROM auth_recuperaciones')).rows[0]!.usado_en).not.toBeNull();
  });
  it('V6: cambiar credenciales fuera de la API invalida enlaces de recuperación previos', async () => {
    await service.forgotPassword('admin@example.test');
    await db.query('UPDATE usuarios SET password_hash=$1 WHERE usuario_id=2', [await hashPassword(nextPassword)]);
    await expect(service.resetPassword(mails[0]!.token, 'Otra.segura.2026!!!')).rejects.toMatchObject({ statusCode: 400 });
  });
  it('V6: cambio de contraseña exige la actual y no permite repetirla', async () => {
    const session = await login();
    expect((await app.inject({ method: 'POST', url: '/auth/change-password', headers: headers(session.accessToken), payload: { currentPassword: 'incorrecta', newPassword: nextPassword } })).statusCode).toBe(401);
    expect((await app.inject({ method: 'POST', url: '/auth/change-password', headers: headers(session.accessToken), payload: { currentPassword: password, newPassword: password } })).statusCode).toBe(400);
  });
  it('V7: el fallo de bitácora revierte toda la creación de usuario', async () => {
    const admin = await login();
    await db.exec(`CREATE FUNCTION test_reject_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'audit offline'; END $$;
      CREATE TRIGGER test_audit BEFORE INSERT ON bitacora FOR EACH ROW EXECUTE FUNCTION test_reject_audit();`);
    try {
      const result = await app.inject({ method: 'POST', url: '/juntas/1/usuarios', headers: headers(admin.accessToken), payload: { username: 'rollback', email: 'rollback@example.test', name: 'Rollback', password, roleIds: [2] } });
      expect(result.statusCode).toBe(500);
      expect((await db.query("SELECT 1 FROM usuarios WHERE nombre_usuario='rollback'")).rows).toHaveLength(0);
    } finally { await db.exec('DROP TRIGGER test_audit ON bitacora; DROP FUNCTION test_reject_audit();'); }
  });
  it('V9: refresh exige Origin permitido y no admite origen externo', async () => {
    const session = await login();
    expect((await app.inject({ method: 'POST', url: '/auth/refresh', headers: { cookie: session.cookie } })).statusCode).toBe(403);
    expect((await refresh(session.cookie, 'https://evil.example')).statusCode).toBe(403);
    expect((await refresh(session.cookie)).statusCode).toBe(200);
  });
  it('V9: login limita intentos con error estándar', async () => {
    const limited = await buildApp(testConfig(), { security: { service, secureCookie: false, sameSite: 'lax', allowedOrigins: [origin], rateLimitMax: 1 } });
    try {
      const req = { method: 'POST' as const, url: '/auth/login', payload: { login: 'admin', password: 'incorrecta' } };
      expect((await limited.inject(req)).statusCode).toBe(401);
      const blocked = await limited.inject(req);
      expect(blocked.statusCode).toBe(429);
      expect(blocked.json().error.code).toBe('TOO_MANY_REQUESTS');
    } finally { await limited.close(); }
  });
  it('V10: FK impide roles no habilitados y unicidad normalizada impide duplicados', async () => {
    await expect(db.query('INSERT INTO usuario_junta_rol(usuario_id,junta_id,rol_id) VALUES(2,2,3)')).rejects.toMatchObject({ code: '23503' });
    await expect(db.query(`INSERT INTO usuarios(nombre_usuario,correo,nombre_completo,password_hash) VALUES(' ADMIN ','new@example.test','Duplicado',$1)`, [hash])).rejects.toMatchObject({ code: '23505' });
  });
  it('V2,V10: el trigger invalida sesiones ante cambios externos de contraseña', async () => {
    const session = await login();
    await db.query('UPDATE usuarios SET password_hash=$1 WHERE usuario_id=2', [await hashPassword(nextPassword)]);
    expect((await app.inject({ url: '/auth/me', headers: headers(session.accessToken) })).statusCode).toBe(401);
  });
  it('contrato OpenAPI publica seguridad y rutas del módulo', async () => {
    const spec = (await app.inject('/docs/json')).json();
    expect(spec.components.securitySchemes.bearerAuth.scheme).toBe('bearer');
    expect(spec.paths['/auth/login']).toBeDefined();
    expect(spec.paths['/juntas/{juntaId}/usuarios']).toBeDefined();
  });
  it('V11: todas las FK TypeScript coinciden con el catálogo canónico', async () => {
    const catalog = JSON.parse(await readFile(new URL('../src/db/generated/catalog-constraints.json', import.meta.url), 'utf8'));
    for (const table of Object.values(generatedSchema)) {
      const metadata = getTableConfig(table);
      for (const key of metadata.foreignKeys) {
        const reference = key.reference();
        const canonical = catalog.foreignKeys.find((fk: { name: string; table_name: string }) => fk.name === key.getName() && fk.table_name === metadata.name);
        expect(canonical, key.getName()).toBeDefined();
        expect(reference.columns.map((column) => column.name)).toEqual(canonical.columns_from);
        expect(reference.foreignColumns.map((column) => column.name)).toEqual(canonical.columns_to);
      }
    }
  });
  it('V5: solo superadmin edita cuentas globales y no retira su propio acceso', async () => {
    const admin = await login();
    const root = await login('root');
    expect((await app.inject({ method: 'PATCH', url: '/usuarios/3', headers: headers(admin.accessToken), payload: { superadmin: true } })).statusCode).toBe(403);
    expect((await app.inject({ method: 'PATCH', url: '/usuarios/1', headers: headers(root.accessToken), payload: { active: false } })).statusCode).toBe(409);
    const reader = await login('lector');
    expect((await app.inject({ method: 'PATCH', url: '/usuarios/3', headers: headers(root.accessToken), payload: { name: 'Nombre corregido' } })).statusCode).toBe(200);
    expect((await app.inject({ url: '/auth/me', headers: headers(reader.accessToken) })).statusCode).toBe(401);
    expect((await app.inject({ url: '/usuarios', headers: headers(root.accessToken) })).statusCode).toBe(200);
  });
  it('V5: editar perfil propio conserva sesión; los permisos globales tienen códigos inmutables', async () => {
    const admin = await login();
    expect((await app.inject({ method: 'PATCH', url: '/auth/me', headers: headers(admin.accessToken), payload: { name: 'Mi nombre' } })).statusCode).toBe(200);
    expect((await app.inject({ url: '/auth/me', headers: headers(admin.accessToken) })).json().user.name).toBe('Mi nombre');
    const root = await login('root');
    const created = await app.inject({ method: 'POST', url: '/permisos', headers: headers(root.accessToken), payload: { code: 'catalogos.ver', description: 'Consultar' } });
    expect(created.statusCode).toBe(201);
    expect((await app.inject({ method: 'PATCH', url: `/permisos/${created.json().id}`, headers: headers(root.accessToken), payload: { code: 'otro' } })).statusCode).toBe(400);
    expect((await app.inject({ method: 'PATCH', url: `/permisos/${created.json().id}`, headers: headers(root.accessToken), payload: { description: 'Catálogos' } })).statusCode).toBe(200);
  });
});
