import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './generated/schema.js';
import * as relations from './generated/relations.js';

export function createDatabase(connectionString: string) {
  const pool = new Pool({
    connectionString,
    max: 5,
    connectionTimeoutMillis: 10_000,
    idleTimeoutMillis: 30_000,
  });

  const db = drizzle(pool, { schema: { ...schema, ...relations } });
  return { db, pool };
}
