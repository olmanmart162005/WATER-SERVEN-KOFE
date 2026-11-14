import { describe, expect, inject, it } from 'vitest';
import { createIntegrationDatabase } from './integration-database.js';

declare module 'vitest' {
  export interface ProvidedContext { pgliteTemplatePath?: string }
}

describe.skipIf(Boolean(process.env.TEST_DATABASE_URL))('plantilla PGlite aislada por ejecución', () => {
  it('recibe una plantilla del esquema DBA para todos los workers', () => {
    expect(inject('pgliteTemplatePath')).toBeTypeOf('string');
  });
  it('cada instancia conserva su esquema y datos independientes', async () => {
    const first = await createIntegrationDatabase();
    let second: Awaited<ReturnType<typeof createIntegrationDatabase>> | undefined;
    try {
      second = await createIntegrationDatabase();
      await first.db.exec('CREATE TABLE fixture_marker(id integer);');
      await first.db.query('INSERT INTO juntas(nombre) VALUES($1)', ['Solo primera']);
      expect((await second.db.query<{ marker: string | null }>("SELECT to_regclass('public.fixture_marker')::text AS marker")).rows).toEqual([{ marker: null }]);
      expect((await second.db.query('SELECT 1 FROM juntas')).rows).toEqual([]);
      expect((await second.db.query<{ n: number }>("SELECT count(*)::int AS n FROM pg_tables WHERE schemaname='public'")).rows).toEqual([{ n: 34 }]);
      expect((await second.db.query<{ n: number }>("SELECT count(*)::int AS n FROM pg_proc WHERE pronamespace='public'::regnamespace AND prolang <> 13")).rows).toEqual([{ n: 43 }]);
      expect((await second.db.query<{ n: number }>("SELECT count(*)::int AS n FROM pg_trigger WHERE NOT tgisinternal AND tgrelid IN (SELECT oid FROM pg_class WHERE relnamespace='public'::regnamespace)")).rows).toEqual([{ n: 18 }]);
    } finally { await first.db.close(); await second?.db.close(); }
  });
});
