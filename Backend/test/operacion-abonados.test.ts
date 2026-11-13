import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { abonadoBody, conexionBody, seedOperacion, startFixture, type Fixture, type SeedIds } from './helpers-integration.js';

let f: Fixture;
let ids: SeedIds;
beforeAll(async () => { f = await startFixture(); }, 60000);
beforeEach(async () => { await f.reset(); ids = await seedOperacion(f.db); });
afterAll(async () => { await f.close(); });

it('crea, consulta, edita y lista abonados con nombre completo y bitácora', async () => {
  const admin = await f.token();
  const created = (await f.req('POST', '/juntas/1/abonados', admin, abonadoBody(ids), 201)).json();
  expect(created).toMatchObject({ juntaId: 1, estado: 'activo', nombreCompleto: 'Ana Lopez', dni: '0801199012345', terceraEdad: false });
  await f.req('PATCH', `/juntas/1/abonados/${created.abonadoId}`, admin, { telefono: '88887777', segundoNombre: 'Maria' });
  const detail = (await f.req('GET', `/juntas/1/abonados/${created.abonadoId}`, admin)).json();
  expect(detail).toMatchObject({ telefono: '88887777', nombreCompleto: 'Ana Maria Lopez', conexiones: [] });
  const list = (await f.req('GET', '/juntas/1/abonados?search=maria', admin)).json().items;
  expect(list).toHaveLength(1);
  expect((await f.req('GET', '/juntas/1/abonados?search=zzz', admin)).json().items).toEqual([]);
  expect((await f.req('GET', '/juntas/1/abonados?estado=inactivo', admin)).json().items).toEqual([]);
  const audit = await f.db.query<{ accion: string }>("SELECT accion FROM bitacora WHERE tabla='abonados' ORDER BY bitacora_id");
  expect(audit.rows.map((r) => r.accion)).toEqual(['CREAR_ABONADO', 'EDITAR_ABONADO']);
});

it('la fecha de nacimiento fija la tarifa de tercera edad por trigger del DBA', async () => {
  const admin = await f.token();
  const senior = (await f.req('POST', '/juntas/1/abonados', admin, abonadoBody(ids, { dni: '0801195012345', fechaNacimiento: '1950-05-01' }), 201)).json();
  expect(senior).toMatchObject({ tipoTarifaId: ids.terceraEdadId, terceraEdad: true });
  await f.req('POST', '/juntas/1/abonados', admin, abonadoBody(ids, { dni: '0801199912345', tipoTarifaId: ids.terceraEdadId }), 400);
  await f.req('POST', '/juntas/1/abonados', admin, abonadoBody(ids, { dni: '0801199812345', fechaNacimiento: '2999-01-01' }), 400);
});

it('valida entrada: DNI, estricto, tarifa de otra junta o inexistente, DNI duplicado', async () => {
  const admin = await f.token();
  await f.req('POST', '/juntas/1/abonados', admin, abonadoBody(ids, { dni: '123' }), 400);
  await f.req('POST', '/juntas/1/abonados', admin, abonadoBody(ids, { campoAjeno: 1 }), 400);
  await f.req('POST', '/juntas/1/abonados', admin, abonadoBody(ids, { tipoTarifaId: 9999 }), 404);
  await f.req('POST', '/juntas/1/abonados', admin, abonadoBody(ids), 201);
  await f.req('POST', '/juntas/1/abonados', admin, abonadoBody(ids), 409);
  await f.req('PATCH', '/juntas/1/abonados/1', admin, {}, 400);
});

it('no desactiva un abonado con conexiones vivas, pero sí tras cancelarlas', async () => {
  const admin = await f.token();
  const abonado = (await f.req('POST', '/juntas/1/abonados', admin, abonadoBody(ids), 201)).json();
  const conexion = (await f.req('POST', '/juntas/1/conexiones', admin, conexionBody(abonado.abonadoId, ids), 201)).json();
  await f.req('PATCH', `/juntas/1/abonados/${abonado.abonadoId}/estado`, admin, { activo: false }, 409);
  await f.req('POST', `/juntas/1/conexiones/${conexion.conexionId}/cancelar`, admin, {});
  await f.req('PATCH', `/juntas/1/abonados/${abonado.abonadoId}/estado`, admin, { activo: false }, 204);
  expect((await f.req('GET', `/juntas/1/abonados/${abonado.abonadoId}`, admin)).json().estado).toBe('inactivo');
});

it('V4/V23: sin token 401, tesorero 403, administrador de otra junta 403, id ajeno 404', async () => {
  const admin = await f.token();
  const created = (await f.req('POST', '/juntas/1/abonados', admin, abonadoBody(ids), 201)).json();
  expect((await f.app.inject('/juntas/1/abonados')).statusCode).toBe(401);
  const treasurer = await f.token('demo.tesorero');
  await f.req('GET', '/juntas/1/abonados', treasurer, undefined, 403);
  await f.req('POST', '/juntas/1/abonados', treasurer, abonadoBody(ids), 403);
  const other = await f.token('demo.admin_b');
  await f.req('GET', '/juntas/1/abonados', other, undefined, 403);
  const root = await f.token('demo.root');
  await f.req('GET', `/juntas/2/abonados/${created.abonadoId}`, root, undefined, 404);
});

it('V7: si la bitácora falla, el abonado no queda creado', async () => {
  const admin = await f.token();
  await f.db.exec(`CREATE FUNCTION reject_abonado_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.accion='CREAR_ABONADO' THEN RAISE EXCEPTION 'audit unavailable'; END IF; RETURN NEW; END; $$;
    CREATE TRIGGER reject_abonado_audit BEFORE INSERT ON bitacora FOR EACH ROW EXECUTE FUNCTION reject_abonado_audit();`);
  try {
    await f.req('POST', '/juntas/1/abonados', admin, abonadoBody(ids), 500);
    expect((await f.db.query('SELECT 1 FROM abonados')).rows).toHaveLength(0);
  } finally {
    await f.db.exec('DROP TRIGGER reject_abonado_audit ON bitacora; DROP FUNCTION reject_abonado_audit();');
  }
});
