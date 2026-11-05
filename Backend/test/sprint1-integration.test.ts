import { PGlite } from '@electric-sql/pglite';
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';
import { beforeAll,beforeEach,afterAll,expect,it } from 'vitest';
import type { FastifyInstance,HTTPMethods } from 'fastify';
import { initializeDevelopmentFixture,seedDevelopmentFixture } from '../scripts/development-fixture.js';
import { LocalSecurityPool } from '../scripts/local-security-db.js';
import { buildApp } from '../src/app.js';
import { SecurityRepository } from '../src/security/repository.js';
import { SecurityService } from '../src/security/service.js';
import { hashPassword } from '../src/security/crypto.js';
import { testConfig } from './helpers.js';
import { PostgresCalendarioRepository } from '../src/modules/juntas/calendario.repository.js';
import { inspectSecuritySchema } from '../src/security/schema-readiness.js';
let db:PGlite,app:FastifyInstance,hash:string;
const password='Temporal.segura.2026!';
beforeAll(async()=>{
 db=new PGlite({extensions:{btree_gist}});await initializeDevelopmentFixture(db);hash=await hashPassword(password);
 const service=await SecurityService.create(new SecurityRepository(new LocalSecurityPool(db)),'testing-secret-with-at-least-thirty-two-bytes',{async sendReset(){}});
 app=await buildApp(testConfig(),{security:{service,secureCookie:false,sameSite:'lax',allowedOrigins:['http://localhost:5173'],rateLimitMax:1000}});await app.ready();
},60000);
beforeEach(async()=>{await db.exec('TRUNCATE public.usuarios,public.juntas,public.roles RESTART IDENTITY CASCADE');await seedDevelopmentFixture(db,hash);});
afterAll(async()=>{await app?.close();await db?.close();});
async function token(user='demo.admin_a') {const r=await app.inject({method:'POST',url:'/auth/login',payload:{login:user,password}});expect(r.statusCode,r.body).toBe(200);return r.json().accessToken as string;}
async function req(method:HTTPMethods,url:string,access:string,payload?:object,status=200) {
 const response=await app.inject({method,url,headers:{authorization:`Bearer ${access}`},...(payload?{payload}:{})});expect(response.statusCode,response.body).toBe(status);return response;
}
async function sector(access:string,junta=1,nombre='Centro') {return (await req('POST',`/juntas/${junta}/sectores`,access,{nombre},201)).json().sectorId as number;}
async function tipo(access:string,junta=1) {return (await req('POST',`/juntas/${junta}/tipos-tarifa`,access,{nombre:'General',codigo:'GENERAL'},201)).json().tipoTarifaId as number;}

it('V26: runtime protege las rutas reales; GET /juntas conserva el contrato existente',async()=>{
 for(const url of ['/juntas/1','/juntas/1/configuracion','/juntas/1/sectores','/juntas/1/calles','/juntas/1/tipos-tarifa','/juntas/1/tarifas','/juntas/1/bitacora','/bitacora']) expect((await app.inject(url)).statusCode,url).toBe(401);
 const access=await token();const list=(await req('GET','/juntas',access)).json();expect(list).toEqual([{id:1,name:'Demo Junta A',active:true}]);
 const spec=(await app.inject('/docs/json')).json();expect(spec.paths['/juntas'].get).toBeDefined();expect(spec.paths['/juntas'].post).toBeDefined();
 expect(spec.paths['/juntas/{juntaId}/sectores'].post.security).toEqual([{bearerAuth:[]}]);expect(spec.paths['/juntas/{juntaId}/configuracion'].get.responses['200']).toBeDefined();
 expect(spec.paths['/juntas/{juntaId}'].get.parameters.map((p:{name:string})=>p.name)).toEqual(['juntaId']);
 expect(spec.paths['/juntas/{juntaId}/sectores/{registroId}'].patch.parameters.every((p:{required:boolean})=>p.required)).toBe(true);
});
it('V26: permisos reales de junta, rol y cambio temporal bloquean las operaciones',async()=>{
 const admin=await token(),treasurer=await token('demo.tesorero');
 for(const access of [treasurer]) for(const url of ['/juntas/1','/juntas/1/sectores','/juntas/1/bitacora']) await req('GET',url,access,undefined,403);
 await req('GET','/juntas/2/sectores',admin,undefined,403);await req('POST','/juntas',admin,{nombre:'No autorizado'},403);
 await db.exec('UPDATE usuarios SET debe_cambiar_password=true WHERE usuario_id=2');const changed=await token();await req('GET','/juntas/1/sectores',changed,undefined,403);
});
it('V27: juntas usan campos vigentes, logo binario y estados protegidos',async()=>{
 const root=await token('demo.root'),admin=await token();
 const created=(await req('POST','/juntas',root,{nombre:'Nueva',direccion:'Centro',logoBase64:'aG9sYQ=='},201)).json();expect(created.logoBase64).toBe('aG9sYQ==');
 expect((await db.query<{hex:string}>("SELECT encode(logo,'hex') AS hex FROM juntas WHERE junta_id=$1",[created.id])).rows[0]!.hex).toBe('686f6c61');
 await req('PATCH','/juntas/1',admin,{nombre:'Renombrada'});expect((await req('GET','/juntas/1',admin)).json().nombre).toBe('Renombrada');
 await req('PATCH','/juntas/1',admin,{activa:false},403);await req('PATCH','/juntas/1/estado',root,{activa:false},409);
 await req('PATCH',`/juntas/${created.id}/estado`,root,{activa:false},204);await req('PATCH',`/juntas/${created.id}/estado`,root,{activa:true},204);
 await req('POST','/juntas',root,{nombre:'Antigua',departamento:'Sin columna'},400);
});
it('V27: configuracion persiste en juntas con HNL, dia 1-28 e importes exactos',async()=>{
 const access=await token();const original=(await req('GET','/juntas/1/configuracion',access)).json();expect(original.moneda).toBe('HNL');
 await req('PATCH','/juntas/1/configuracion',access,{costoPegue:'1234.56',diaVencimientoMes:28});
 const stored=(await req('GET','/juntas/1/configuracion',access)).json();expect(stored.costoPegue).toBe('1234.56');expect(stored.mesesSuspension).toBe(original.mesesSuspension);
 expect((await db.query<{amount:string}>('SELECT costo_pegue::text AS amount FROM juntas WHERE junta_id=1')).rows[0]!.amount).toBe('1234.56');
 for(const body of [{diaVencimientoMes:29},{moneda:'USD'},{costoPegue:1.234},{costoPegue:1.0000001},{costoPegue:'10000000000.00'},{},{campoAjeno:true}]) await req('PATCH','/juntas/1/configuracion',access,body,400);
 await req('PUT','/juntas/1/configuracion',access,{...stored,mesesSuspension:6});
});
it('V27: sectores/calles persisten, estados funcionan y consultas recorren pertenencia',async()=>{
 const access=await token(),s=await sector(access);
 const calle=(await req('POST','/juntas/1/calles',access,{nombre:'Principal',sectorId:s},201)).json();expect(calle.juntaId).toBe(1);
 await req('PATCH',`/juntas/1/sectores/${s}`,access,{nombre:'Norte'});await req('PATCH',`/juntas/1/calles/${calle.calleId}`,access,{nombre:'Secundaria'});
 await req('PATCH',`/juntas/1/sectores/${s}/estado`,access,{activo:false},204);await req('PATCH',`/juntas/1/calles/${calle.calleId}/estado`,access,{activa:false},204);
 expect((await req('GET','/juntas/1/calles?sectorId='+s,access)).json()[0]).toMatchObject({nombre:'Secundaria',activa:false,sectorNombre:'Norte'});
 await req('POST','/juntas/1/calles',access,{nombre:'Sin sector'},400);await req('POST','/juntas/1/sectores',access,{nombre:'Norte'},409);
});
it('V4,V27: ni root puede introducir relacion cruzada o junta distinta en el cuerpo',async()=>{
 const root=await token('demo.root'),s=await sector(root,1),other=await sector(root,2,'Sur');
 await req('POST','/juntas/1/sectores',root,{nombre:'Cruce',juntaId:2},400);
 await req('POST','/juntas/1/calles',root,{nombre:'Cruce',sectorId:other},404);
 const calle=(await req('POST','/juntas/1/calles',root,{nombre:'Valida',sectorId:s},201)).json();
 await req('PATCH',`/juntas/1/calles/${calle.calleId}`,root,{sectorId:other},404);
 await req('PATCH',`/juntas/2/calles/${calle.calleId}`,root,{nombre:'Ajena'},404);
});
it('V27: tipos/tarifas respetan codigo, decimal y exclusion de vigencias',async()=>{
 const access=await token(),id=await tipo(access);
 const first=(await req('POST','/juntas/1/tarifas',access,{tipoTarifaId:id,montoMensual:'123.45',vigenteDesde:'2026-01-01',vigenteHasta:'2026-01-31'},201)).json();expect(first.montoMensual).toBe(123.45);
 await req('POST','/juntas/1/tarifas',access,{tipoTarifaId:id,montoMensual:200,vigenteDesde:'2026-01-20'},409);
 await req('POST','/juntas/1/tarifas',access,{tipoTarifaId:id,montoMensual:200,vigenteDesde:'2026-02-01'},201);
 await req('PATCH',`/juntas/1/tarifas/${first.tarifaId}`,access,{vigenteHasta:'2026-02-05'},409);
 expect((await req('GET',`/juntas/1/tipos-tarifa/${id}/tarifas`,access)).json()).toHaveLength(2);
 await req('PATCH',`/juntas/1/tipos-tarifa/${id}`,access,{descripcion:'Actualizada'});await req('PATCH',`/juntas/1/tipos-tarifa/${id}/estado`,access,{activo:false},204);
 expect((await req('GET','/juntas/1/tipos-tarifa',access)).json()[0]).toMatchObject({codigo:'GENERAL',descripcion:'Actualizada',activo:false});
});
it('V27: fechas, montos y relaciones de tarifas invalidas no producen escrituras',async()=>{
 const root=await token('demo.root'),id=await tipo(root,2);await req('POST','/juntas/1/tarifas',root,{tipoTarifaId:id,montoMensual:100,vigenteDesde:'2026-01-01'},404);
 const own=await tipo(root,1);
 for(const body of [{montoMensual:0,vigenteDesde:'2026-01-01'},{montoMensual:1.234,vigenteDesde:'2026-01-01'},{montoMensual:100,vigenteDesde:'2026-02-30'},{montoMensual:100,vigenteDesde:'2026-03-01',vigenteHasta:'2026-01-01'}]) await req('POST','/juntas/1/tarifas',root,{tipoTarifaId:own,...body},400);
 expect((await req('GET','/juntas/1/tarifas',root)).json()).toEqual([]);
});
it('V7,V26: modificacion y bitacora comparten transaccion y apuntan al registro correcto',async()=>{
 const access=await token(),s=await sector(access);
 const calle=(await req('POST','/juntas/1/calles',access,{nombre:'Primera',sectorId:s},201)).json();
 const rows=(await db.query<{registro_id:number;detalle:{module:string;fields:string[]}}>("SELECT registro_id,detalle FROM bitacora WHERE accion='CREAR_CALLE'")).rows;
 expect(Number(rows[0]!.registro_id)).toBe(calle.calleId);expect(rows[0]!.detalle).toEqual({module:'catalogos',fields:['sectorId','nombre']});
 await db.exec(`CREATE FUNCTION reject_catalog_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.accion='CREAR_SECTOR' THEN RAISE EXCEPTION 'audit unavailable'; END IF; RETURN NEW; END; $$;
  CREATE TRIGGER reject_catalog_audit BEFORE INSERT ON bitacora FOR EACH ROW EXECUTE FUNCTION reject_catalog_audit();`);
 try {await req('POST','/juntas/1/sectores',access,{nombre:'Rollback'},500);expect((await req('GET','/juntas/1/sectores',access)).json().some((r:{nombre:string})=>r.nombre==='Rollback')).toBe(false);}
 finally {await db.exec('DROP TRIGGER reject_catalog_audit ON bitacora;DROP FUNCTION reject_catalog_audit();');}
});
it('V26: bitacora filtra por junta y pagina, solo root consulta global, no expone detalle arbitrario',async()=>{
 const root=await token('demo.root'),admin=await token();await sector(root,1,'Uno');await sector(root,2,'Dos');
 const logins=(await req('GET','/juntas/1/bitacora?accion=LOGIN',admin)).json();expect(logins.length).toBeGreaterThan(0);expect(logins[0].ipOrigen).toBe('127.0.0.1');
 await db.exec(`INSERT INTO bitacora(junta_id,usuario_id,accion,detalle) VALUES(1,1,'EXTERNA','{"token":"private","password":"private","module":"test"}');`);
 const local=(await req('GET','/juntas/1/bitacora?limit=1',admin)).json();expect(local).toHaveLength(1);expect(local[0].detalle).toEqual({module:'test'});
 const all=(await req('GET','/bitacora?accion=CREAR_SECTOR',root)).json();expect(all).toHaveLength(2);expect(new Set(all.map((r:{juntaId:number})=>r.juntaId))).toEqual(new Set([1,2]));
 await req('GET','/bitacora',admin,undefined,403);await req('GET','/juntas/2/bitacora',admin,undefined,403);await req('GET','/juntas/1/bitacora?limit=101',admin,undefined,400);
});
it('V26: cambios de rol e inactivacion de junta se aplican en la siguiente operacion',async()=>{
 const access=await token();await req('GET','/juntas/1/sectores',access);
 await db.exec('DELETE FROM usuarios_roles WHERE usuario_id=2');await req('POST','/juntas/1/sectores',access,{nombre:'No permitido'},403);
 const root=await token('demo.root');await req('PATCH','/juntas/2/estado',root,{activa:false},204);await req('GET','/juntas/2/sectores',root,undefined,403);
});
it('V28: calendario pendiente no aparece como operacion funcional ni consulta tablas inexistentes',async()=>{
 const access=await token();await req('GET','/juntas/1/calendario',access,undefined,404);
 const repository=new PostgresCalendarioRepository(new LocalSecurityPool(db));await expect(repository.findByJunta()).rejects.toThrow('Calendario pendiente');
});
it('V27: comprobacion de arranque detecta columnas operativas y exclusion de tarifas faltantes',async()=>{
 const pool=new LocalSecurityPool(db);expect((await inspectSecuritySchema(pool)).ready).toBe(true);
 await db.exec('BEGIN;ALTER TABLE sectores RENAME COLUMN estado TO estado_faltante;ALTER TABLE tarifas DROP CONSTRAINT ex_tarifas_sin_traslape;');
 try {
  const result=await inspectSecuritySchema(pool);expect(result.ready).toBe(false);expect(result.pending).toContain('sectores.estado');expect(result.pending).toContain('ex_tarifas_sin_traslape');
 } finally {await db.exec('ROLLBACK');}
});
