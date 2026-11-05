import {useState} from "react"
import {Link} from "react-router"
import {useAuth} from "@/components/auth-provider"
import {FormDrawer} from "@/components/catalogo-drawers"
import {Badge} from "@/components/ui/badge"
import {Button} from "@/components/ui/button"
import {Card,CardContent} from "@/components/ui/card"
import {Field,FieldDescription,FieldLabel} from "@/components/ui/field"
import {Input} from "@/components/ui/input"
import {Select,SelectContent,SelectItem,SelectTrigger,SelectValue} from "@/components/ui/select"
import {Table,TableBody,TableCell,TableHead,TableHeader,TableRow} from "@/components/ui/table"
import {Textarea} from "@/components/ui/textarea"
import {useApiResource} from "@/hooks/use-api-resource"
import {api,jsonBody} from "@/lib/api"
import {hoyLocal,type ApiSector} from "@/lib/operaciones-api"

type Configuracion={cicloDias:number|null;horasTurno:string|null;fechaBase:string|null;horaInicio:string}
type Turno={distribucionId:number;juntaId:number;sectorId:number;sectorNombre:string;fecha:string;horaInicio:string;horaFin:string;estado:"programada"|"en_curso"|"completada"|"cancelada";observaciones:string|null}
type Rango={desde:string;hasta:string}
type Filtros=Rango&{sector:string;estado:string}
type Editor={tipo:"crear"|"editar"|"configurar"|"generar"|"cancelar";turno?:Turno}
const estados={programada:"Programada",en_curso:"En curso",completada:"Completada",cancelada:"Cancelada"}
const fechaVisible=(value:string)=>value.split("-").reverse().join("/")
const rangoValido=(value:Rango)=>Boolean(value.desde&&value.hasta&&value.hasta>=value.desde&&(Date.parse(value.hasta)-Date.parse(value.desde))/86400000<366)
function mesActual():Filtros{
 const hoy=hoyLocal(),[year,month]=hoy.split("-").map(Number)
 return {desde:`${hoy.slice(0,7)}-01`,hasta:`${hoy.slice(0,7)}-${new Date(year,month,0).getDate()}`,sector:"todos",estado:"todos"}
}
function CamposRango({value,onChange,prefix="filtro"}:{value:Rango;onChange:(value:Rango)=>void;prefix?:string}){
 return <>
  <Field><FieldLabel htmlFor={`${prefix}-calendario-desde`}>Desde</FieldLabel><Input id={`${prefix}-calendario-desde`} type="date" required value={value.desde} onChange={event=>onChange({...value,desde:event.target.value})}/></Field>
  <Field><FieldLabel htmlFor={`${prefix}-calendario-hasta`}>Hasta</FieldLabel><Input id={`${prefix}-calendario-hasta`} type="date" required value={value.hasta} onChange={event=>onChange({...value,hasta:event.target.value})}/></Field>
 </>
}
function ConfigurarCiclo({initial,onSave,onClose}:{initial:Configuracion;onSave:(body:object)=>Promise<void>;onClose:()=>void}){
 const [form,setForm]=useState({cicloDias:String(initial.cicloDias??2),horasTurno:initial.horasTurno??"2.00",fechaBase:initial.fechaBase??hoyLocal(),horaInicio:initial.horaInicio})
 const valido=/^\d+$/.test(form.cicloDias)&&Number(form.cicloDias)>=1&&Number(form.cicloDias)<=30&&/^\d{1,2}(\.\d{1,2})?$/.test(form.horasTurno)&&Number(form.horasTurno)>0&&Number(form.horasTurno)<=24&&Boolean(form.fechaBase&&form.horaInicio)
 return <FormDrawer open onOpenChange={open=>{if(!open)onClose()}} titulo="Configurar distribución" descripcion="El ciclo se repite desde la fecha base y asigna sectores activos en orden de ID. Guardar no modifica turnos existentes." etiquetaGuardar="Guardar ciclo" valido={valido} onSubmit={()=>onSave({...form,cicloDias:Number(form.cicloDias)})}>
  <Field><FieldLabel htmlFor="ciclo-dias">Días del ciclo</FieldLabel><Input id="ciclo-dias" type="number" min={1} max={30} required value={form.cicloDias} onChange={e=>setForm({...form,cicloDias:e.target.value})}/><FieldDescription>Cada sector recibe un turno por ciclo.</FieldDescription></Field>
  <Field><FieldLabel htmlFor="ciclo-horas">Horas por turno</FieldLabel><Input id="ciclo-horas" inputMode="decimal" required value={form.horasTurno} onChange={e=>setForm({...form,horasTurno:e.target.value.replace(",",".")})}/></Field>
  <Field><FieldLabel htmlFor="ciclo-fecha">Fecha base</FieldLabel><Input id="ciclo-fecha" type="date" required value={form.fechaBase} onChange={e=>setForm({...form,fechaBase:e.target.value})}/></Field>
  <Field><FieldLabel htmlFor="ciclo-inicio">Hora inicial del día</FieldLabel><Input id="ciclo-inicio" type="time" step={1} required value={form.horaInicio} onChange={e=>setForm({...form,horaInicio:e.target.value})}/></Field>
 </FormDrawer>
}
function EditarTurno({initial,sectores,onSave,onClose}:{initial:Turno|undefined;sectores:ApiSector[];onSave:(body:object)=>Promise<void>;onClose:()=>void}){
 const [form,setForm]=useState({sectorId:initial?String(initial.sectorId):"",fecha:initial?.fecha??hoyLocal(),horaInicio:initial?.horaInicio??"06:00",horaFin:initial?.horaFin??"08:00",observaciones:initial?.observaciones??""})
 const options=sectores.filter(s=>s.activo||s.sectorId===initial?.sectorId)
 return <FormDrawer open onOpenChange={open=>{if(!open)onClose()}} titulo={initial?"Editar turno":"Nuevo turno"} descripcion="Horario local del sector. Los turnos iniciados, completados o cancelados conservan su historial." etiquetaGuardar={initial?"Guardar turno":"Crear turno"} valido={Boolean(form.sectorId&&form.fecha&&form.horaInicio&&form.horaFin&&form.horaFin.padEnd(8,":00")>form.horaInicio.padEnd(8,":00"))} onSubmit={()=>onSave({...form,sectorId:Number(form.sectorId),observaciones:form.observaciones.trim()||null})}>
  <Field><FieldLabel htmlFor="turno-sector">Sector</FieldLabel><Select value={form.sectorId} onValueChange={value=>setForm({...form,sectorId:value})}><SelectTrigger id="turno-sector"><SelectValue placeholder="Seleccioná un sector"/></SelectTrigger><SelectContent>{options.map(s=><SelectItem key={s.sectorId} value={String(s.sectorId)}>{s.nombre}{s.activo?"":" (inactivo)"}</SelectItem>)}</SelectContent></Select></Field>
  <Field><FieldLabel htmlFor="turno-fecha">Fecha del turno</FieldLabel><Input id="turno-fecha" type="date" required value={form.fecha} onChange={e=>setForm({...form,fecha:e.target.value})}/></Field>
  <Field><FieldLabel htmlFor="turno-inicio">Hora de inicio</FieldLabel><Input id="turno-inicio" type="time" step={1} required value={form.horaInicio} onChange={e=>setForm({...form,horaInicio:e.target.value})}/></Field>
  <Field><FieldLabel htmlFor="turno-fin">Hora de finalización</FieldLabel><Input id="turno-fin" type="time" step={1} required value={form.horaFin} onChange={e=>setForm({...form,horaFin:e.target.value})}/><FieldDescription>El turno debe terminar el mismo día, después de su inicio.</FieldDescription></Field>
  <Field><FieldLabel htmlFor="turno-observaciones">Observaciones</FieldLabel><Textarea id="turno-observaciones" maxLength={200} value={form.observaciones} onChange={e=>setForm({...form,observaciones:e.target.value})}/></Field>
 </FormDrawer>
}
function GenerarTurnos({initial,onSave,onClose}:{initial:Rango;onSave:(body:Rango)=>Promise<void>;onClose:()=>void}){
 const [rango,setRango]=useState<Rango>({desde:initial.desde,hasta:initial.hasta})
 return <FormDrawer open onOpenChange={open=>{if(!open)onClose()}} titulo="Generar turnos" descripcion="Usa el ciclo configurado y los sectores activos. Repetir el mismo rango no duplica turnos ni reemplaza los existentes." etiquetaGuardar="Generar turnos" valido={rangoValido(rango)} onSubmit={()=>onSave(rango)}>
  <CamposRango value={rango} onChange={setRango} prefix="generar"/><FieldDescription>Hasta 366 días. Ante horarios superpuestos se revierte todo el lote.</FieldDescription>
 </FormDrawer>
}
export function CalendarioPanel(){
 const auth=useAuth(),base=`/juntas/${auth.juntaId}/calendario`
 const [borrador,setBorrador]=useState(mesActual),[filtros,setFiltros]=useState(mesActual),[offset,setOffset]=useState(0)
 const [editor,setEditor]=useState<Editor|null>(null),[message,setMessage]=useState<string|null>(null)
 const sectores=useApiResource<ApiSector[]>(auth.juntaId?`/juntas/${auth.juntaId}/sectores`:null,auth.identityKey)
 const config=useApiResource<Configuracion>(auth.juntaId?`${base}/configuracion`:null,auth.identityKey)
 const query=new URLSearchParams({desde:filtros.desde,hasta:filtros.hasta,limit:"26",offset:String(offset)})
 if(filtros.sector!=="todos")query.set("sectorId",filtros.sector)
 if(filtros.estado!=="todos")query.set("estado",filtros.estado)
 const resource=useApiResource<Turno[]>(auth.juntaId?`${base}?${query}`:null,auth.identityKey)
 const rows=(resource.data??[]).slice(0,25),canEdit=auth.can("catalogos.editar")
 const error=resource.error||sectores.error||config.error
 const close=()=>setEditor(null)
 async function save(path:string,body:object,method:"POST"|"PATCH"|"PUT",notice:string){await api(path,{method,body:jsonBody(body)});setMessage(notice);setOffset(0);resource.reload()}
 return <div className="flex flex-col gap-4 px-4 lg:px-6">
  <p className="text-muted-foreground">Programación de distribución por sector. Fechas y horas locales de la junta.</p>
  {message&&<p role="status" className="text-success">{message}</p>}
  {error&&<><p role="alert" className="text-destructive">{error}</p><Button variant="outline" onClick={()=>{resource.reload();sectores.reload();config.reload()}}>Reintentar calendario</Button></>}
  {canEdit&&<div className="flex flex-wrap gap-2">
   <Button disabled={sectores.loading||Boolean(sectores.error)||!sectores.data?.some(s=>s.activo)} onClick={()=>{setMessage(null);setEditor({tipo:"crear"})}}>Nuevo turno</Button>
   <Button variant="outline" disabled={config.loading||Boolean(config.error)} onClick={()=>setEditor({tipo:"configurar"})}>Configurar distribución</Button>
   <Button variant="outline" disabled={config.loading||!config.data?.fechaBase||!sectores.data?.some(s=>s.activo)} onClick={()=>{setMessage(null);setEditor({tipo:"generar"})}}>Generar turnos</Button>
  </div>}
  {!sectores.loading&&!sectores.error&&!sectores.data?.some(s=>s.activo)&&<p>Creá un sector activo en <Link className="underline" to="/catalogos">Catálogos</Link> para programar turnos.</p>}
  {config.data&&<p className="text-sm text-muted-foreground">{config.data.fechaBase?`Ciclo: ${config.data.cicloDias} días · ${config.data.horasTurno} horas por turno · desde ${fechaVisible(config.data.fechaBase)} a las ${config.data.horaInicio}`:"El ciclo automático todavía no está configurado. Podés crear turnos manuales."}</p>}
  <form className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-5" onSubmit={e=>{e.preventDefault();if(!rangoValido(borrador))return;setFiltros({...borrador});setOffset(0);setEditor(null);resource.reload()}}>
   <CamposRango value={borrador} onChange={value=>setBorrador({...borrador,...value})}/>
   <Field><FieldLabel htmlFor="filtro-sector-calendario">Sector del calendario</FieldLabel><Select value={borrador.sector} onValueChange={sector=>setBorrador({...borrador,sector})}><SelectTrigger id="filtro-sector-calendario"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="todos">Todos los sectores</SelectItem>{sectores.data?.map(s=><SelectItem key={s.sectorId} value={String(s.sectorId)}>{s.nombre}</SelectItem>)}</SelectContent></Select></Field>
   <Field><FieldLabel htmlFor="filtro-estado-calendario">Estado del turno</FieldLabel><Select value={borrador.estado} onValueChange={estado=>setBorrador({...borrador,estado})}><SelectTrigger id="filtro-estado-calendario"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="todos">Todos los estados</SelectItem>{Object.entries(estados).map(([value,label])=><SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent></Select></Field>
   <Button type="submit" variant="outline" disabled={resource.loading||!rangoValido(borrador)}>Filtrar calendario</Button>
  </form>
  <Card className="py-0"><CardContent className="p-0"><Table><TableHeader><TableRow><TableHead>Fecha</TableHead><TableHead>Sector</TableHead><TableHead>Horario</TableHead><TableHead>Estado</TableHead><TableHead>Observaciones</TableHead>{canEdit&&<TableHead>Acciones</TableHead>}</TableRow></TableHeader><TableBody>
   {resource.loading?<TableRow><TableCell colSpan={canEdit?6:5} role="status">Cargando calendario…</TableCell></TableRow>:resource.error?<TableRow><TableCell colSpan={canEdit?6:5}>No se pudo cargar el calendario.</TableCell></TableRow>:!rows.length?<TableRow><TableCell colSpan={canEdit?6:5}>No hay turnos para este rango y filtros.</TableCell></TableRow>:rows.map(row=><TableRow key={row.distribucionId}>
    <TableCell>{fechaVisible(row.fecha)}</TableCell><TableCell>{row.sectorNombre}</TableCell><TableCell>{row.horaInicio} – {row.horaFin}</TableCell><TableCell><Badge variant="outline">{estados[row.estado]}</Badge></TableCell><TableCell>{row.observaciones??"—"}</TableCell>
    {canEdit&&<TableCell><div className="flex gap-2"><Button variant="outline" size="sm" disabled={row.estado!=="programada"} aria-label={`Editar turno ${row.distribucionId}`} onClick={()=>setEditor({tipo:"editar",turno:row})}>Editar</Button><Button variant="outline" size="sm" disabled={row.estado!=="programada"} aria-label={`Cancelar turno ${row.distribucionId}`} onClick={()=>setEditor({tipo:"cancelar",turno:row})}>Cancelar turno</Button></div></TableCell>}
   </TableRow>)}
  </TableBody></Table></CardContent></Card>
  <div className="flex items-center justify-end gap-3"><Button variant="outline" disabled={resource.loading||offset===0} onClick={()=>{setOffset(Math.max(0,offset-25));close()}}>Anterior</Button><span>Página {Math.floor(offset/25)+1}</span><Button variant="outline" disabled={resource.loading||Boolean(resource.error)||(resource.data?.length??0)<=25} onClick={()=>{setOffset(offset+25);close()}}>Siguiente</Button></div>
  {editor?.tipo==="configurar"&&config.data&&<ConfigurarCiclo initial={config.data} onClose={close} onSave={async body=>{await save(`${base}/configuracion`,body,"PUT","Ciclo guardado. Los turnos existentes se conservan.");config.reload()}}/>}
  {editor&&(editor.tipo==="crear"||editor.tipo==="editar")&&<EditarTurno key={editor.turno?.distribucionId??"new"} initial={editor.turno} sectores={sectores.data??[]} onClose={close} onSave={body=>save(editor.turno?`${base}/${editor.turno.distribucionId}`:base,body,editor.turno?"PATCH":"POST","Turno guardado")}/>}
  {editor?.tipo==="generar"&&<GenerarTurnos initial={filtros} onClose={close} onSave={async body=>{const result=await api<{generados:number}>(`${base}/generar`,{method:"POST",body:jsonBody(body)});setMessage(`Generación completada: ${result.generados} turnos nuevos. Los turnos anteriores se conservan.`);setFiltros({...filtros,...body});setBorrador({...borrador,...body});setOffset(0);resource.reload()}}/>}
  {editor?.tipo==="cancelar"&&editor.turno&&<FormDrawer open onOpenChange={open=>{if(!open)close()}} titulo="Cancelar turno" descripcion="El turno conservará su historial y quedará sin opción de edición o reactivación en esta pantalla." etiquetaGuardar="Confirmar cancelación" valido onSubmit={()=>save(`${base}/${editor.turno!.distribucionId}/estado`,{estado:"cancelada"},"PATCH","Turno cancelado")}><p>{editor.turno.sectorNombre} · {fechaVisible(editor.turno.fecha)} · {editor.turno.horaInicio} – {editor.turno.horaFin}</p></FormDrawer>}
 </div>
}
