import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { api, jsonBody, type ApiRole } from "@/lib/api"

function RoleForm({ role, juntaId, onSaved, onCancel }: { role: ApiRole | null; juntaId: number; onSaved: () => void; onCancel: () => void }) {
  const [code,setCode]=useState(role?.code ?? "")
  const [name,setName]=useState(role?.name ?? "")
  const [description,setDescription]=useState(role?.description ?? "")
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState<string|null>(null)
  return <form className="flex min-h-0 flex-1 flex-col" onSubmit={async event=>{
    event.preventDefault();if(busy)return;setBusy(true);setError(null)
    try{await api(role?`/roles/${role.id}`:"/roles",{method:role?"PUT":"POST",body:jsonBody({juntaId:role?.juntaId ?? juntaId,code,name,description:description||null})});onSaved()}
    catch(reason){setError((reason as Error).message)}finally{setBusy(false)}
  }}><div className="flex-1 overflow-y-auto px-4 pb-4"><FieldGroup>
    <Field><FieldLabel htmlFor="role-code">Código del rol</FieldLabel><Input id="role-code" required readOnly={Boolean(role)} pattern="[A-Za-z][A-Za-z0-9_.-]*" maxLength={30} value={code} disabled={busy} onChange={e=>setCode(e.target.value)} /></Field>
    <Field><FieldLabel htmlFor="role-name">Nombre del rol</FieldLabel><Input id="role-name" required maxLength={60} value={name} disabled={busy} onChange={e=>setName(e.target.value)} /></Field>
    <Field><FieldLabel htmlFor="role-description">Descripción</FieldLabel><Textarea id="role-description" maxLength={200} value={description} disabled={busy} onChange={e=>setDescription(e.target.value)} /></Field>
    <FieldDescription>El rol pertenece a la junta #{role?.juntaId ?? juntaId}. Sus capacidades dependen de la política de seguridad aprobada; crear un código nuevo no concede administración.</FieldDescription>
    {error&&<p role="alert" className="text-destructive">{error}</p>}
  </FieldGroup></div><DrawerFooter className="flex-row justify-between border-t"><Button type="button" variant="outline" disabled={busy} onClick={onCancel}>Cancelar</Button><Button type="submit" disabled={busy||!code.trim()||!name.trim()}>{busy?"Guardando…":"Guardar rol"}</Button></DrawerFooter></form>
}
export function RolDrawer({open,onOpenChange,rol,juntaId,onSaved}:{open:boolean;onOpenChange:(open:boolean)=>void;rol:ApiRole|null;juntaId:number;onSaved:()=>void}){
 return <Drawer open={open} onOpenChange={onOpenChange} direction="right"><DrawerContent className="data-[vaul-drawer-direction=right]:w-full data-[vaul-drawer-direction=right]:sm:max-w-lg"><DrawerHeader><DrawerTitle>{rol?"Editar rol":"Nuevo rol"}</DrawerTitle><DrawerDescription>Roles de la junta seleccionada.</DrawerDescription></DrawerHeader><RoleForm key={rol?.id??"new"} role={rol} juntaId={juntaId} onSaved={()=>{onSaved();onOpenChange(false)}} onCancel={()=>onOpenChange(false)} /></DrawerContent></Drawer>
}
