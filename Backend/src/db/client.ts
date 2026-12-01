import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './generated-development/schema.js';
import * as relations from './generated-development/relations.js';

export function createDatabase(connectionString: string) {
  const pool = new Pool({
    connectionString,
    max: 5,
    connectionTimeoutMillis: 10_000,
    idleTimeoutMillis: 30_000,
  });
  // Sin este manejador, el corte de una conexión inactiva por parte del servidor (p. ej. Neon) tumba el proceso.
  pool.on('error', () => { console.error('Se perdió una conexión inactiva de la base de datos; se abrirá otra cuando sea necesaria.'); });

  const db = drizzle(pool, { schema: { ...schema, ...relations } });
  return { db, pool };
}
