import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { randomBytes, randomUUID } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/config/env.js';
import { hashPassword } from '../src/security/crypto.js';
import { SecurityRepository } from '../src/security/repository.js';
import { SecurityService } from '../src/security/service.js';
import { LocalSecurityPool } from './local-security-db.js';

if (process.env.NODE_ENV === 'production') throw new Error('La demo solo está disponible en desarrollo local');
const dataName = process.env.DEMO_DATA_NAME ?? 'security-demo';
if (!/^[a-z0-9-]+$/.test(dataName)) throw new Error('DEMO_DATA_NAME debe ser un nombre de carpeta local');
const directory = new URL(`../.local/${dataName}/`, import.meta.url);
const frontendOrigin = new URL(process.env.DEMO_FRONTEND_URL ?? 'http://localhost:5174').origin;
await mkdir(directory, { recursive: true });
const credentialsPath = new URL('credentials.json', directory);
let credentials: { password: string; jwtSecret: string; users: string[] };
try { credentials = JSON.parse(await readFile(credentialsPath, 'utf8')); }
catch (error) {
  if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  credentials = { password: randomBytes(24).toString('base64url'), jwtSecret: randomBytes(48).toString('base64url'),
    users: ['demo.root', 'demo.admin_a', 'demo.lector', 'demo.admin_b'] };
  await writeFile(credentialsPath, JSON.stringify(credentials, null, 2), { mode: 0o600 });
}
const db = new PGlite(fileURLToPath(new URL('postgres/', directory)));
const initialized = (await db.query<{ exists: string | null }>("SELECT to_regclass('public.usuarios') AS exists")).rows[0]?.exists;
if (!initialized) {
  const baseline = await readFile(new URL('../src/db/generated/0000_eager_dragon_lord.sql', import.meta.url), 'utf8');
  const start = baseline.indexOf('/*');
  const end = baseline.lastIndexOf('*/');
  if (start < 0 || end <= start) throw new Error('Snapshot SQL inválido');
  await db.exec(baseline.slice(start + 2, end));
  await db.exec(await readFile(new URL('../database/proposals/001_security.sql', import.meta.url), 'utf8'));
  const passwordHash = await hashPassword(credentials.password);
  await db.exec(`INSERT INTO juntas(nombre) VALUES('Demo Junta A'),('Demo Junta B');
    INSERT INTO roles(codigo,nombre) VALUES('ADMIN_DEMO','Administrador demo'),('LECTOR_DEMO','Lector demo');
    INSERT INTO rol_permiso(rol_id,permiso_id) SELECT 1,permiso_id FROM permisos;
    INSERT INTO rol_permiso(rol_id,permiso_id) SELECT 2,permiso_id FROM permisos WHERE codigo IN('usuarios.ver','roles.ver');
    INSERT INTO junta_roles_asignables(junta_id,rol_id) SELECT junta_id,rol_id FROM juntas CROSS JOIN roles;`);
  for (const [index, username] of credentials.users.entries()) {
    await db.query('INSERT INTO usuarios(nombre_usuario,correo,nombre_completo,password_hash,es_superadmin) VALUES($1,$2,$1,$3,$4)',
      [username, `${username}@example.test`, passwordHash, index === 0]);
  }
  await db.exec(`INSERT INTO usuario_junta_rol(usuario_id,junta_id,rol_id) VALUES(2,1,1),(3,1,2),(3,2,2),(4,2,1);`);
}
// Compatibilidad con demos locales creadas durante la revisión inicial de esta propuesta.
const recoveryVersion = await db.query(`SELECT 1 FROM information_schema.columns
  WHERE table_schema='public' AND table_name='auth_recuperaciones' AND column_name='version_credencial'`);
if (!recoveryVersion.rows.length) {
  await db.exec(`ALTER TABLE auth_recuperaciones ADD COLUMN version_credencial integer NOT NULL DEFAULT 0;
    UPDATE auth_recuperaciones SET usado_en=now() WHERE usado_en IS NULL;
    ALTER TABLE auth_recuperaciones ADD CONSTRAINT ck_demo_recovery_version CHECK(version_credencial>=0);`);
}
const port = Number(process.env.DEMO_PORT ?? 3001);
const origins = [frontendOrigin, `http://localhost:${port}`, `http://127.0.0.1:${port}`];
const service = await SecurityService.create(new SecurityRepository(new LocalSecurityPool(db)), credentials.jwtSecret, {
  async sendReset(email, token) {
    const mails = new URL('mail/', directory);
    await mkdir(mails, { recursive: true });
    await writeFile(new URL(`${randomUUID()}.json`, mails), JSON.stringify({ email, url: `${frontendOrigin}/cambiar-contrasena?token=${token}` }, null, 2), { mode: 0o600 });
  },
});
const config = loadConfig({ NODE_ENV: 'development', HOST: '127.0.0.1', PORT: String(port), CORS_ORIGINS: origins.join(',') });
const rateLimitMax = Number(process.env.DEMO_RATE_LIMIT_MAX ?? 10);
if (!Number.isInteger(rateLimitMax) || rateLimitMax < 1 || rateLimitMax > 10000) throw new Error('DEMO_RATE_LIMIT_MAX inválido');
const app = await buildApp(config, { security: { service, secureCookie: false, sameSite: 'lax', allowedOrigins: origins, rateLimitMax } });
app.addHook('onClose', () => db.close());
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => { void app.close(); });
try {
  await app.listen({ host: config.host, port: config.port });
  console.log(`Demo local: http://localhost:${port}/docs`);
  console.log(`Usuarios y contraseña: Backend/.local/${dataName}/credentials.json`);
} catch (error) { await app.close(); throw error; }
