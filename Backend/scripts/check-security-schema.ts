import { config } from 'dotenv';
import { fileURLToPath } from 'node:url';
import { Pool } from 'pg';

config({ path: fileURLToPath(new URL('../.env', import.meta.url)), quiet: true });
if (!process.env.DATABASE_URL) throw new Error('Falta DATABASE_URL');
const pool = new Pool({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 10000 });
try {
  const tables = ['auth_sesiones', 'auth_refresh_tokens', 'auth_recuperaciones', 'junta_roles_asignables'];
  const result = await pool.query<{ name: string; present: boolean }>(`
    SELECT name,to_regclass('public.' || name) IS NOT NULL AS present FROM unnest($1::text[]) name`, [tables]);
  const columns = await pool.query<{ column_name: string }>(`SELECT column_name FROM information_schema.columns
    WHERE table_schema='public' AND table_name='usuarios' AND column_name=ANY($1::text[])`, [['debe_cambiar_password', 'auth_version']]);
  const pending = result.rows.filter((row) => !row.present).map((row) => row.name);
  for (const name of ['debe_cambiar_password', 'auth_version']) if (!columns.rows.some((row) => row.column_name === name)) pending.push(`usuarios.${name}`);
  const recoveryVersion = await pool.query(`SELECT 1 FROM information_schema.columns WHERE table_schema='public'
    AND table_name='auth_recuperaciones' AND column_name='version_credencial'`);
  if (!recoveryVersion.rows.length) pending.push('auth_recuperaciones.version_credencial');
  console.log(JSON.stringify({ ready: pending.length === 0, pending }, null, 2));
  if (pending.length) process.exitCode = 1;
} catch {
  console.error('No se pudo inspeccionar la migración de seguridad. Revisá conexión y permisos.');
  process.exitCode = 1;
} finally { await pool.end(); }
