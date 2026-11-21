import { useConfirmarDescarte } from "@/components/descartar-cambios"
import { CargandoFormulario, FilasCargando } from "@/components/estados-carga"
﻿import {useState} from 'react'
import {useAuth} from '@/components/auth-provider'
import {useApiResource} from '@/hooks/use-api-resource'
import {useRegistroDisponible} from '@/hooks/use-registro-disponible'
import {api,jsonBody} from '@/lib/api'
import type {Solicitud} from '@/lib/registro'
import {Button} from '@/components/ui/button'
import {Input} from '@/components/ui/input'
import {Textarea} from '@/components/ui/textarea'
import {Field,FieldLabel,FieldGroup,FieldDescription} from '@/components/ui/field'
import {Drawer,DrawerContent,DrawerHeader,DrawerTitle,DrawerDescription,DrawerFooter} from '@/components/ui/drawer'
import {Table,TableHeader,TableHead,TableRow,TableBody,TableCell} from '@/components/ui/table'
import {Select,SelectTrigger,SelectValue,SelectContent,SelectGroup,SelectItem} from '@/components/ui/select'

function SolicitudDetalle({id,onClose,onSaved}:{id:number;onClose:()=>void;onSaved:(message:string)=>void}){
  const auth=useAuth(),resource=useApiResource<Solicitud>(`/solicitudes-registro/${id}`,auth.identityKey)
  const [mode,setMode]=useState<'aprobacion'|'rechazo'|null>(null),[dni,setDni]=useState(''),[motivo,setMotivo]=useState('')
  const [busy,setBusy]=useState(false),[error,setError]=useState<string|null>(null)
  const row=resource.data
  const descarte=useConfirmarDescarte(open=>{if(!open)onClose()})
  return <Drawer open onOpenChange={open=>{if(!busy)descarte.onOpenChange(open)}} direction="right">{descarte.dialogo}<DrawerContent {...descarte.propsContenido} className="data-[vaul-drawer-direction=right]:w-full data-[vaul-drawer-direction=right]:sm:max-w-lg"><DrawerHeader><DrawerTitle>Solicitud de registro #{id}</DrawerTitle><DrawerDescription>Revisión exclusiva del superadministrador.</DrawerDescription></DrawerHeader>
    <div className="flex-1 overflow-y-auto px-4 pb-4"><FieldGroup>
      {resource.loading&&<CargandoFormulario nombre="solicitud" campos={3} />}
      {resource.error&&<><p role="alert">{resource.error}</p><Button onClick={resource.reload}>Reintentar</Button></>}
      {row&&<><p className="font-semibold">{row.junta.nombre}</p><p>{[row.solicitante.primerNombre,row.solicitante.segundoNombre,row.solicitante.primerApellido,row.solicitante.segundoApellido].filter(Boolean).join(' ')}</p><p>{row.solicitante.correo}</p><p>{row.junta.direccion??'Sin dirección'} · {row.junta.telefono??'Sin teléfono'}</p><p>Correo de junta: {row.junta.correo??'Sin correo'}</p><p>Estado: {row.estado}</p><p>IP: {row.ipSolicitud??'No conservada'}</p><p>Solicitada: {new Date(row.fechaSolicitud).toLocaleString('es-HN')}</p>{row.resueltoEn&&<p>Resolución: {new Date(row.resueltoEn).toLocaleString('es-HN')} · Usuario #{row.resueltoPor}</p>}{row.motivoRechazo&&<p>Motivo: {row.motivoRechazo}</p>}
        {row.estado==='pendiente'&&<><div className="flex flex-wrap gap-2"><Button disabled={busy} onClick={()=>{setMode('aprobacion');setError(null)}}>Aprobar solicitud</Button><Button variant="outline" disabled={busy} onClick={()=>{setMode('rechazo');setError(null)}}>Rechazar solicitud</Button></div>
        {mode&&<form className="flex flex-col gap-4" onSubmit={async event=>{
          event.preventDefault();if(busy)return;setBusy(true);setError(null)
          try{
            const result=await api<{correoEnviado?:boolean}>(`/solicitudes-registro/${id}/${mode}`,{method:'POST',body:jsonBody(mode==='aprobacion'?{dni}:{motivo:motivo.trim()})})
            onSaved(mode==='rechazo'?'Solicitud rechazada':result.correoEnviado===false?'Junta aprobada. Correo pendiente: usar el reinicio administrativo de contraseña.':'Junta aprobada. Se intentó enviar el correo de acceso.');onClose()
          }catch(reason){setError((reason as Error).message)}finally{setBusy(false)}
        }}><FieldDescription>{mode==='aprobacion'?'Confirma la aprobación. Se crearán la junta y su administrador con cambio obligatorio de contraseña.':'Confirma el rechazo indicando un motivo.'}</FieldDescription>
          {mode==='aprobacion'?<Field><FieldLabel htmlFor="aprobacion-dni">DNI del administrador</FieldLabel><Input id="aprobacion-dni" required inputMode="numeric" pattern="[0-9]{13}" maxLength={13} disabled={busy} value={dni} onChange={event=>setDni(event.target.value)}/><FieldDescription>13 dígitos, sin guiones.</FieldDescription></Field>:<Field><FieldLabel htmlFor="rechazo-motivo">Motivo del rechazo</FieldLabel><Textarea id="rechazo-motivo" required maxLength={200} disabled={busy} value={motivo} onChange={event=>setMotivo(event.target.value)}/></Field>}
          {error&&<p role="alert" className="text-destructive">{error}</p>}
          <Button type="submit" disabled={busy||(mode==='aprobacion'?!/^\d{13}$/.test(dni):!motivo.trim())}>{busy?'Resolviendo…':mode==='aprobacion'?'Confirmar aprobación':'Confirmar rechazo'}</Button>
        </form>}</>}
      </>}
    </FieldGroup></div><DrawerFooter><Button variant="outline" disabled={busy} onClick={onClose}>Cerrar</Button></DrawerFooter>
  </DrawerContent></Drawer>
}
export default function SolicitudesRegistroPage(){
  const auth=useAuth(),root=Boolean(auth.session?.user.superadmin),availability=useRegistroDisponible(root)
  const [q,setQ]=useState(''),[estado,setEstado]=useState('todos'),[offset,setOffset]=useState(0),[detail,setDetail]=useState<number|null>(null),[message,setMessage]=useState<string|null>(null)
  const params=new URLSearchParams({limit:'25',offset:String(offset),...(q.trim()?{q:q.trim()}:{}),...(estado==='todos'?{}:{estado})})
  const resource=useApiResource<{items:Solicitud[];total:number}>(root&&availability.state==='available'?`/solicitudes-registro?${params}`:null,auth.identityKey)
  if(!root)return <p role="alert" className="px-4">Solo el superadministrador puede revisar solicitudes de registro.</p>
  if(availability.state==='loading')return <p role="status" className="px-4">Comprobando disponibilidad…</p>
  if(availability.state==='unavailable')return <p role="status" className="px-4">El registro de nuevas juntas no está disponible por ahora</p>
  if(availability.state==='error')return <div className="px-4"><p role="alert">{availability.error}</p><Button onClick={availability.retry}>Reintentar</Button></div>
  return <div className="flex flex-col gap-4 px-4 lg:px-6"><div className="flex flex-wrap gap-3"><Field><FieldLabel htmlFor="solicitudes-q">Buscar solicitudes</FieldLabel><Input id="solicitudes-q" maxLength={100} value={q} onChange={e=>{setQ(e.target.value);setOffset(0)}}/></Field><Field><FieldLabel htmlFor="solicitudes-estado">Estado</FieldLabel><Select value={estado} onValueChange={value=>{setEstado(value);setOffset(0)}}><SelectTrigger id="solicitudes-estado"><SelectValue/></SelectTrigger><SelectContent><SelectGroup>{['todos','pendiente','aprobada','rechazada'].map(value=><SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectGroup></SelectContent></Select></Field></div>
    {message&&<p role="status">{message}</p>}{resource.error&&<div><p role="alert">{resource.error}</p><Button onClick={resource.reload}>Reintentar</Button></div>}
    <Table><TableHeader><TableRow><TableHead>Junta</TableHead><TableHead>Solicitante</TableHead><TableHead>Estado</TableHead><TableHead>Acciones</TableHead></TableRow></TableHeader><TableBody>{resource.loading&&<FilasCargando nombre="solicitudes" columnas={4} />}{!resource.loading&&resource.data?.items.map(row=><TableRow key={row.solicitudId}><TableCell>{row.junta.nombre}</TableCell><TableCell>{row.solicitante.primerNombre} {row.solicitante.primerApellido}</TableCell><TableCell>{row.estado}</TableCell><TableCell><Button variant="outline" onClick={()=>setDetail(row.solicitudId)}>Ver solicitud #{row.solicitudId}</Button></TableCell></TableRow>)}{!resource.loading&&!resource.error&&!resource.data?.items.length&&<TableRow><TableCell colSpan={4}>Sin solicitudes para estos filtros.</TableCell></TableRow>}</TableBody></Table>
    <div className="flex items-center justify-end gap-3"><Button variant="outline" disabled={offset===0||resource.loading} onClick={()=>setOffset(value=>Math.max(0,value-25))}>Anterior</Button><span>Página {Math.floor(offset/25)+1} · {resource.data?.total??0} solicitudes</span><Button variant="outline" disabled={resource.loading||offset+25>=(resource.data?.total??0)} onClick={()=>setOffset(value=>value+25)}>Siguiente</Button></div>
    {detail!==null&&<SolicitudDetalle key={detail} id={detail} onClose={()=>setDetail(null)} onSaved={value=>{setMessage(value);resource.reload()}}/>}
  </div>
}
