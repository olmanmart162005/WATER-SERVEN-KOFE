import { useState } from "react"
import { PencilIcon, PlusIcon } from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { useRoles } from "@/components/roles-provider"
import { RolDrawer } from "@/components/rol-drawer"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { ApiRole } from "@/lib/api"
export default function RolesPermisosPage(){
 const auth=useAuth();const store=useRoles()
 const [editor,setEditor]=useState<{role:ApiRole|null;juntaId:number|null}|null>(null)
 const [message,setMessage]=useState<string|null>(null)
 const roles=store.roles.filter(role=>role.juntaId===auth.juntaId)
 const ownIds=auth.session?.juntas.find(j=>j.id===auth.juntaId)?.roles.map(r=>r.id) ?? []
 const manager=auth.session?.user.superadmin || roles.some(r=>r.active&&r.code===`admin_j${auth.juntaId}`&&ownIds.includes(r.id))
 return <div className="flex flex-col gap-4 px-4 lg:px-6">
  <p className="text-sm text-muted-foreground">Los permisos efectivos se asignan a cada rol de esta junta. El administrador gestiona los roles sin otorgar capacidades que no posee.</p>
  {manager&&auth.can("roles.crear")&&<Button disabled={!auth.juntaId||store.loading} onClick={()=>setEditor({role:null,juntaId:auth.juntaId})}><PlusIcon />Nuevo rol</Button>}
  {message&&<p role="status" className="text-success">{message}</p>}
  {store.error&&<div role="alert"><p>{store.error}</p><Button onClick={store.reload}>Reintentar</Button></div>}
  <Card className="py-0"><CardContent className="p-0"><Table><TableHeader><TableRow><TableHead>Rol</TableHead><TableHead>Código</TableHead><TableHead>Capacidades</TableHead><TableHead>Estado</TableHead>{<TableHead>Acciones</TableHead>}</TableRow></TableHeader><TableBody>
   {store.loading?<TableRow><TableCell colSpan={5} role="status">Cargando roles…</TableCell></TableRow>:roles.map(role=><TableRow key={role.id}><TableCell>{role.name}<p className="text-muted-foreground">{role.description}</p></TableCell><TableCell>{role.code}</TableCell><TableCell><div className="flex flex-wrap gap-1">{role.permissions.length?role.permissions.map(p=><Badge key={p} variant="outline">{p}</Badge>):"Sin permisos"}</div></TableCell><TableCell>{role.active?"Activo":"Inactivo"}</TableCell>{<TableCell><Button variant="ghost" size="icon" aria-label={`Editar rol ${role.name}`} onClick={()=>setEditor({role,juntaId:auth.juntaId})}><PencilIcon /></Button></TableCell>}</TableRow>)}
   {!store.loading&&!roles.length&&<TableRow><TableCell colSpan={5}>No hay roles en esta junta.</TableCell></TableRow>}
  </TableBody></Table></CardContent></Card>
  {editor&&editor.juntaId===auth.juntaId&&auth.juntaId&&<RolDrawer open onOpenChange={open=>{if(!open)setEditor(null)}} rol={editor.role} juntaId={auth.juntaId} onSaved={()=>{setMessage("Rol guardado");store.reload()}} />}
 </div>
}
