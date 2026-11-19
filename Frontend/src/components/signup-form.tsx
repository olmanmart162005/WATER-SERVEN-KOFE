import {useState} from 'react'
import {Link} from 'react-router'
import {Button} from '@/components/ui/button'
import {Field,FieldDescription,FieldGroup,FieldLabel,FieldSet,FieldLegend} from '@/components/ui/field'
import {Input} from '@/components/ui/input'
import {publicApi,jsonBody,ApiError} from '@/lib/api'
import {registroInput} from '@/lib/registro'
import {useRegistroDisponible} from '@/hooks/use-registro-disponible'

const fields=[{key:'juntaNombre',label:'Nombre de la junta',required:true,max:150},{key:'direccion',label:'Dirección',max:250},{key:'telefono',label:'Teléfono',max:20},{key:'juntaCorreo',label:'Correo de la junta',type:'email',max:120},{key:'primerNombre',label:'Primer nombre',required:true,max:150},{key:'segundoNombre',label:'Segundo nombre',max:150},{key:'primerApellido',label:'Primer apellido',required:true,max:150},{key:'segundoApellido',label:'Segundo apellido',max:150},{key:'correo',label:'Correo del solicitante',type:'email',required:true,max:120}] as const
export function SignupForm(){
  const availability=useRegistroDisponible()
  const [form,setForm]=useState<Record<string,string>>({})
  const [busy,setBusy]=useState(false),[error,setError]=useState<string|null>(null),[success,setSuccess]=useState<string|null>(null)
  const [unavailable,setUnavailable]=useState(false)
  if(availability.state==='loading')return <p role="status">Comprobando disponibilidad…</p>
  if(availability.state==='unavailable'||unavailable)return <FieldGroup><p role="status">El registro de nuevas juntas no está disponible por ahora</p><Link to="/login" className="underline">Iniciar sesión</Link></FieldGroup>
  if(availability.state==='error')return <FieldGroup><p role="alert">{availability.error}</p><Button onClick={availability.retry}>Reintentar</Button></FieldGroup>
  const optional=(key:string)=>form[key]?.trim()||undefined
  return <form className="flex flex-col gap-6" onSubmit={async event=>{
    event.preventDefault();if(busy)return;setError(null)
    const parsed=registroInput.safeParse({junta:{nombre:form.juntaNombre??'',direccion:optional('direccion'),telefono:optional('telefono'),correo:optional('juntaCorreo')},solicitante:{primerNombre:form.primerNombre??'',segundoNombre:optional('segundoNombre'),primerApellido:form.primerApellido??'',segundoApellido:optional('segundoApellido'),correo:form.correo??''}})
    if(!parsed.success){setError('Revisa los campos obligatorios, el correo y los límites indicados.');return}
    setBusy(true)
    try{const result=await publicApi<{message:string}>('/registro-juntas',{method:'POST',body:jsonBody(parsed.data)});setSuccess(result.message)}
    catch(reason){if(reason instanceof ApiError&&reason.status===404)setUnavailable(true);else setError((reason as Error).message)}finally{setBusy(false)}
  }}><FieldGroup><h1 className="text-2xl font-bold">Solicitar registro de junta</h1><FieldDescription>La administración revisará la solicitud. No se crea una cuenta hasta su aprobación. Los campos marcados con * son obligatorios.</FieldDescription>
    {['Junta','Solicitante'].map((section,index)=><FieldSet key={section}><FieldLegend>{section}</FieldLegend>{fields.slice(index===0?0:4,index===0?4:9).map(field=><Field key={field.key}><FieldLabel htmlFor={`registro-${field.key}`}>{field.label}{'required' in field&&field.required?' *':''}</FieldLabel><Input id={`registro-${field.key}`} type={'type' in field?field.type:'text'} maxLength={field.max} required={'required' in field&&field.required} disabled={busy||Boolean(success)} value={form[field.key]??''} onChange={event=>setForm(previous=>({...previous,[field.key]:event.target.value}))}/></Field>)}</FieldSet>)}
    {error&&<FieldDescription role="alert" className="text-destructive">{error}</FieldDescription>}
    {success&&<FieldDescription role="status">{success}</FieldDescription>}
    <Button type="submit" disabled={busy||Boolean(success)}>{busy?'Enviando…':'Enviar solicitud'}</Button>
    <FieldDescription>¿Ya tienes cuenta? <Link to="/login" className="underline">Iniciar sesión</Link></FieldDescription>
  </FieldGroup></form>
}
