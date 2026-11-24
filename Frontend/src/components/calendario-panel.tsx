import { CampoFecha } from "@/components/campo-fecha"
import {useMemo,useState} from "react"
import {Link} from "react-router"
import {addHours,endOfMonth,endOfWeek,format,startOfMonth,startOfWeek} from "date-fns"
import {CalendarClockIcon,CalendarPlusIcon,SettingsIcon,WandSparklesIcon} from "lucide-react"
import {useAuth} from "@/components/auth-provider"
import {CalendarioEventos} from "@/components/calendario/calendario-eventos"
import {FormDrawer} from "@/components/catalogo-drawers"
import {EstadoVacio} from "@/components/estado-vacio"
import {BandaFiltros} from "@/components/tabla/banda-filtros"
import {Badge} from "@/components/ui/badge"
import {Button} from "@/components/ui/button"
import {Drawer,DrawerContent,DrawerDescription,DrawerFooter,DrawerHeader,DrawerTitle} from "@/components/ui/drawer"
import {Field,FieldDescription,FieldLabel} from "@/components/ui/field"
import {Input} from "@/components/ui/input"
import {Select,SelectContent,SelectItem,SelectTrigger,SelectValue} from "@/components/ui/select"
import {Textarea} from "@/components/ui/textarea"
import {useApiResource} from "@/hooks/use-api-resource"
import {useTurnosCalendario} from "@/hooks/use-turnos-calendario"
import {api,jsonBody} from "@/lib/api"
import {ESTADOS_TURNO,clasePunto,turnoAEvento,type Turno,type VistaCalendario} from "@/lib/calendario-eventos"
import {avisarExito} from "@/lib/avisar"
import {ahoraHonduras,hora12Texto} from "@/lib/hora-honduras"
import {hoyLocal,type ApiSector} from "@/lib/operaciones-api"
import { TituloModulo } from "@/components/ayuda-tutorial"

type Configuracion={cicloDias:number|null;horasTurno:string|null;fechaBase:string|null;horaInicio:string}
type Rango={desde:string;hasta:string}
type Prefill={fecha:string;horaInicio:string;horaFin:string}
type Editor={tipo:"crear"|"editar"|"configurar"|"generar"|"cancelar";turno?:Turno;prefill?:Prefill}
const fechaVisible=(value:string)=>value.split("-").reverse().join("/")
const rangoValido=(value:Rango)=>Boolean(value.desde&&value.hasta&&value.hasta>=value.desde&&(Date.parse(value.hasta)-Date.parse(value.desde))/86400000<366)
const iso=(d:Date)=>format(d,"yyyy-MM-dd")
/** Rango de fechas que cubre lo visible: la cuadrícula del mes (lunes a domingo), la semana o el día. */
function rangoVisible(fecha:Date,vista:VistaCalendario):Rango{
 if(vista==="dia")return {desde:iso(fecha),hasta:iso(fecha)}
 if(vista==="semana")return {desde:iso(startOfWeek(fecha,{weekStartsOn:1})),hasta:iso(endOfWeek(fecha,{weekStartsOn:1}))}
 return {desde:iso(startOfWeek(startOfMonth(fecha),{weekStartsOn:1})),hasta:iso(endOfWeek(endOfMonth(fecha),{weekStartsOn:1}))}
}
function CamposRango({value,onChange,prefix="filtro"}:{value:Rango;onChange:(value:Rango)=>void;prefix?:string}){
 return <>
  <Field><FieldLabel htmlFor={`${prefix}-calendario-desde`}>Desde</FieldLabel><CampoFecha id={`${prefix}-calendario-desde`} required value={value.desde} onChange={desde=>onChange({...value,desde})}/></Field>
  <Field><FieldLabel htmlFor={`${prefix}-calendario-hasta`}>Hasta</FieldLabel><CampoFecha id={`${prefix}-calendario-hasta`} required min={value.desde||undefined} value={value.hasta} onChange={hasta=>onChange({...value,hasta})}/></Field>
 </>
}
function ConfigurarCiclo({initial,onSave,onClose}:{initial:Configuracion;onSave:(body:object)=>Promise<void>;onClose:()=>void}){
 const [form,setForm]=useState({cicloDias:String(initial.cicloDias??2),horasTurno:initial.horasTurno??"2.00",fechaBase:initial.fechaBase??hoyLocal(),horaInicio:initial.horaInicio})
 const valido=/^\d+$/.test(form.cicloDias)&&Number(form.cicloDias)>=1&&Number(form.cicloDias)<=30&&/^\d{1,2}(\.\d{1,2})?$/.test(form.horasTurno)&&Number(form.horasTurno)>0&&Number(form.horasTurno)<=24&&Boolean(form.fechaBase&&form.horaInicio)
 return <FormDrawer open onOpenChange={open=>{if(!open)onClose()}} titulo="Configurar distribución" descripcion="El ciclo se repite desde la fecha base y asigna sectores activos en orden de ID. Guardar no modifica turnos existentes." etiquetaGuardar="Guardar ciclo" valido={valido} onSubmit={()=>onSave({...form,cicloDias:Number(form.cicloDias)})}>
  <Field><FieldLabel htmlFor="ciclo-dias">Días del ciclo</FieldLabel><Input id="ciclo-dias" type="number" min={1} max={30} required value={form.cicloDias} onChange={e=>setForm({...form,cicloDias:e.target.value})}/><FieldDescription>Cada sector recibe un turno por ciclo.</FieldDescription></Field>
  <Field><FieldLabel htmlFor="ciclo-horas">Horas por turno</FieldLabel><Input id="ciclo-horas" inputMode="decimal" required value={form.horasTurno} onChange={e=>setForm({...form,horasTurno:e.target.value.replace(",",".")})}/></Field>
  <Field><FieldLabel htmlFor="ciclo-fecha">Fecha base</FieldLabel><CampoFecha id="ciclo-fecha" required value={form.fechaBase} onChange={fechaBase=>setForm({...form,fechaBase})}/></Field>
  <Field><FieldLabel htmlFor="ciclo-inicio">Hora inicial del día</FieldLabel><Input id="ciclo-inicio" type="time" step={1} required value={form.horaInicio} onChange={e=>setForm({...form,horaInicio:e.target.value})}/></Field>
 </FormDrawer>
}
function EditarTurno({initial,prefill,sectores,onSave,onClose}:{initial:Turno|undefined;prefill?:Prefill;sectores:ApiSector[];onSave:(body:object)=>Promise<void>;onClose:()=>void}){
 const [form,setForm]=useState({sectorId:initial?String(initial.sectorId):"",fecha:initial?.fecha??prefill?.fecha??hoyLocal(),horaInicio:initial?.horaInicio??prefill?.horaInicio??"06:00",horaFin:initial?.horaFin??prefill?.horaFin??"08:00",observaciones:initial?.observaciones??""})
 const options=sectores.filter(s=>s.activo||s.sectorId===initial?.sectorId)
 return <FormDrawer open onOpenChange={open=>{if(!open)onClose()}} titulo={initial?"Editar turno":"Nuevo turno"} descripcion="Horario local del sector. Los turnos iniciados, completados o cancelados conservan su historial." etiquetaGuardar={initial?"Guardar turno":"Crear turno"} valido={Boolean(form.sectorId&&form.fecha&&form.horaInicio&&form.horaFin&&form.horaFin.padEnd(8,":00")>form.horaInicio.padEnd(8,":00"))} onSubmit={()=>onSave({...form,sectorId:Number(form.sectorId),observaciones:form.observaciones.trim()||null})}>
  <Field><FieldLabel htmlFor="turno-sector">Sector</FieldLabel><Select value={form.sectorId} onValueChange={value=>setForm({...form,sectorId:value})}><SelectTrigger id="turno-sector"><SelectValue placeholder="Selecciona un sector"/></SelectTrigger><SelectContent>{options.map(s=><SelectItem key={s.sectorId} value={String(s.sectorId)}>{s.nombre}{s.activo?"":" (inactivo)"}</SelectItem>)}</SelectContent></Select></Field>
  <Field><FieldLabel htmlFor="turno-fecha">Fecha del turno</FieldLabel><CampoFecha id="turno-fecha" required value={form.fecha} onChange={fecha=>setForm({...form,fecha})}/></Field>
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
 const [fecha,setFecha]=useState(ahoraHonduras),[vista,setVista]=useState<VistaCalendario>("mes")
 const [sector,setSector]=useState("todos"),[estado,setEstado]=useState("todos")
 const [editor,setEditor]=useState<Editor|null>(null),[detalle,setDetalle]=useState<Turno|null>(null)
 const setMessage=(texto:string|null)=>{if(texto)avisarExito(texto)}
 const rango=useMemo(()=>rangoVisible(fecha,vista),[fecha,vista])
 const sectores=useApiResource<ApiSector[]>(auth.juntaId?`/juntas/${auth.juntaId}/sectores`:null,auth.identityKey)
 const config=useApiResource<Configuracion>(auth.juntaId?`${base}/configuracion`:null,auth.identityKey)
 const turnos=useTurnosCalendario(auth.juntaId?base:null,auth.identityKey,rango.desde,rango.hasta,sector,estado)
 const eventos=useMemo(()=>(turnos.data??[]).map(turnoAEvento),[turnos.data])
 const canEdit=auth.can("catalogos.editar")
 const hayActivos=Boolean(sectores.data?.some(s=>s.activo))
 const error=turnos.error||sectores.error||config.error
 const close=()=>setEditor(null)
 async function save(path:string,body:object,method:"POST"|"PATCH"|"PUT",notice:string){await api(path,{method,body:jsonBody(body)});setMessage(notice);turnos.reload()}
 const crearEn=(inicio:Date)=>{
  if(!canEdit||!hayActivos)return
  const fin=addHours(inicio,2),mismoDia=fin.getDate()===inicio.getDate()
  setMessage(null);setDetalle(null)
  setEditor({tipo:"crear",prefill:{fecha:iso(inicio),horaInicio:format(inicio,"HH:mm"),horaFin:mismoDia?format(fin,"HH:mm"):"23:59"}})
 }
 return <div className="flex flex-1 flex-col gap-4 px-4 lg:px-6">
  <div className="space-y-1 pt-1">
   <TituloModulo modulo="calendario">Calendario</TituloModulo>
   {config.data&&<p className="text-sm text-muted-foreground">{config.data.fechaBase?`Ciclo de ${config.data.cicloDias} días · ${config.data.horasTurno} h por turno · desde el ${fechaVisible(config.data.fechaBase)} a las ${hora12Texto(config.data.horaInicio)}`:"Ciclo automático sin configurar: puedes crear turnos manuales."}</p>}
  </div>
  {error&&<div role="alert" className="flex flex-wrap items-center gap-3"><p className="text-destructive">{error}</p><Button variant="outline" onClick={()=>{turnos.reload();sectores.reload();config.reload()}}>Reintentar calendario</Button></div>}
  {turnos.truncado&&<p role="status" className="text-sm text-muted-foreground">Hay más turnos de los que se pueden mostrar a la vez en este rango. Acota la vista o filtra por sector.</p>}
  <BandaFiltros etiqueta="Filtrar calendario">
   <label htmlFor="filtro-sector-calendario" className="text-xs text-muted-foreground">Sector</label>
   <Select value={sector} onValueChange={setSector}><SelectTrigger id="filtro-sector-calendario" className="w-44 bg-background"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="todos">Todos los sectores</SelectItem>{sectores.data?.map(s=><SelectItem key={s.sectorId} value={String(s.sectorId)}>{s.nombre}</SelectItem>)}</SelectContent></Select>
   <label htmlFor="filtro-estado-calendario" className="text-xs text-muted-foreground">Estado</label>
   <Select value={estado} onValueChange={setEstado}><SelectTrigger id="filtro-estado-calendario" className="w-40 bg-background"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="todos">Todos los estados</SelectItem>{Object.entries(ESTADOS_TURNO).map(([value,label])=><SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent></Select>
   {canEdit&&<div className="ml-auto flex flex-wrap gap-2">
    <Button variant="outline" className="bg-background" disabled={config.loading||Boolean(config.error)} onClick={()=>setEditor({tipo:"configurar"})}><SettingsIcon/>Configurar distribución</Button>
    <Button variant="outline" className="bg-background" disabled={config.loading||!config.data?.fechaBase||!hayActivos} onClick={()=>{setMessage(null);setEditor({tipo:"generar"})}}><WandSparklesIcon/>Generar turnos</Button>
    <Button disabled={sectores.loading||Boolean(sectores.error)||!hayActivos} onClick={()=>{setMessage(null);setEditor({tipo:"crear"})}}><CalendarPlusIcon/>Nuevo turno</Button>
   </div>}
  </BandaFiltros>
  {!sectores.loading&&!sectores.error&&!hayActivos
   ? <EstadoVacio icono={CalendarClockIcon} titulo="Aún no hay sectores activos" descripcion="Para programar turnos de distribución hace falta al menos un sector activo en el catálogo." accion={<Button asChild><Link to="/catalogos">Ir a Sectores</Link></Button>}/>
   : <div className="-mx-4 -mt-4 flex flex-col border-b bg-card lg:-mx-6"><CalendarioEventos fecha={fecha} onFecha={setFecha} vista={vista} onVista={setVista} eventos={eventos} cargando={turnos.loading} onSeleccionar={e=>{setMessage(null);setDetalle(e.turno)}} onCrear={canEdit&&hayActivos?crearEn:undefined}/></div>}
  {detalle&&<Drawer open onOpenChange={open=>{if(!open)setDetalle(null)}} direction="right"><DrawerContent className="data-[vaul-drawer-direction=right]:w-full data-[vaul-drawer-direction=right]:sm:max-w-md">
   <DrawerHeader><DrawerTitle>Turno de {detalle.sectorNombre}</DrawerTitle><DrawerDescription>Detalle del turno de distribución.</DrawerDescription></DrawerHeader>
   <dl className="flex-1 space-y-4 overflow-y-auto px-4 pb-4 text-sm">
    <div><dt className="text-muted-foreground">Fecha</dt><dd className="font-medium">{fechaVisible(detalle.fecha)}</dd></div>
    <div><dt className="text-muted-foreground">Horario</dt><dd className="font-medium">{hora12Texto(detalle.horaInicio)} – {hora12Texto(detalle.horaFin)}</dd></div>
    <div><dt className="text-muted-foreground">Estado</dt><dd><Badge variant="outline" className="gap-1.5"><span className={clasePunto(detalle.estado)} aria-hidden="true"/>{ESTADOS_TURNO[detalle.estado]}</Badge></dd></div>
    <div><dt className="text-muted-foreground">Observaciones</dt><dd>{detalle.observaciones??"—"}</dd></div>
   </dl>
   {canEdit&&<DrawerFooter className="flex-row justify-between border-t"><Button variant="outline" disabled={detalle.estado!=="programada"} aria-label={`Cancelar turno ${detalle.distribucionId}`} onClick={()=>{setEditor({tipo:"cancelar",turno:detalle});setDetalle(null)}}>Cancelar turno</Button><Button disabled={detalle.estado!=="programada"} aria-label={`Editar turno ${detalle.distribucionId}`} onClick={()=>{setEditor({tipo:"editar",turno:detalle});setDetalle(null)}}>Editar</Button></DrawerFooter>}
  </DrawerContent></Drawer>}
  {editor?.tipo==="configurar"&&config.data&&<ConfigurarCiclo initial={config.data} onClose={close} onSave={async body=>{await save(`${base}/configuracion`,body,"PUT","Ciclo guardado. Los turnos existentes se conservan.");config.reload()}}/>}
  {editor&&(editor.tipo==="crear"||editor.tipo==="editar")&&<EditarTurno key={editor.turno?.distribucionId??`new-${editor.prefill?.fecha}-${editor.prefill?.horaInicio}`} initial={editor.turno} prefill={editor.prefill} sectores={sectores.data??[]} onClose={close} onSave={body=>save(editor.turno?`${base}/${editor.turno.distribucionId}`:base,body,editor.turno?"PATCH":"POST","Turno guardado")}/>}
  {editor?.tipo==="generar"&&<GenerarTurnos initial={rango} onClose={close} onSave={async body=>{const result=await api<{generados:number}>(`${base}/generar`,{method:"POST",body:jsonBody(body)});setMessage(`Generación completada: ${result.generados} turnos nuevos. Los turnos anteriores se conservan.`);turnos.reload()}}/>}
  {editor?.tipo==="cancelar"&&editor.turno&&<FormDrawer open onOpenChange={open=>{if(!open)close()}} titulo="Cancelar turno" descripcion="El turno conservará su historial y quedará sin opción de edición o reactivación en esta pantalla." etiquetaGuardar="Confirmar cancelación" valido onSubmit={()=>save(`${base}/${editor.turno!.distribucionId}/estado`,{estado:"cancelada"},"PATCH","Turno cancelado")}><p>{editor.turno.sectorNombre} · {fechaVisible(editor.turno.fecha)} · {hora12Texto(editor.turno.horaInicio)} – {hora12Texto(editor.turno.horaFin)}</p></FormDrawer>}
 </div>
}
