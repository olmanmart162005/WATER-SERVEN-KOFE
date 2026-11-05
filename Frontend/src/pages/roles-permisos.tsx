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
 const auth=useAuth();const store=useRoles();const root=Boolean(auth.session?.user.superadmin)
 const [editor,setEditor]=useState<{role:ApiRole|null}|null>(null)
 const [message,setMessage]=useState<string|null>(null)
 const roles=store.roles.filter(role=>role.juntaId===auth.juntaId)
 return <div className="space-y-4 px-4 lg:px-6">
  <p className="text-sm text-muted-foreground">Los roles pertenecen a esta junta. Solo superadmin y su administrador tienen capacidades de administración de usuarios; los demás roles no las reciben.</p>
  {root&&<Button disabled={!auth.juntaId||store.loading} onClick={()=>setEditor({role:null})}><PlusIcon />Nuevo rol</Button>}
  {message&&<p role="status" className="text-success">{message}</p>}
  {store.error&&<div role="alert"><p>{store.error}</p><Button onClick={store.reload}>Reintentar</Button></div>}
  <Card className="py-0"><CardContent className="p-0"><Table><TableHeader><TableRow><TableHead>Rol</TableHead><TableHead>Código</TableHead><TableHead>Capacidades</TableHead><TableHead>Estado</TableHead>{root&&<TableHead>Acciones</TableHead>}</TableRow></TableHeader><TableBody>
   {store.loading?<TableRow><TableCell colSpan={5} role="status">Cargando roles…</TableCell></TableRow>:roles.map(role=><TableRow key={role.id}><TableCell>{role.name}<p className="text-muted-foreground">{role.description}</p></TableCell><TableCell>{role.code}</TableCell><TableCell><div className="flex flex-wrap gap-1">{role.permissions.length?role.permissions.map(p=><Badge key={p} variant="outline">{p}</Badge>):"Sin administración de usuarios"}</div></TableCell><TableCell>{role.active?"Activo":"Inactivo"}</TableCell>{root&&<TableCell><Button variant="ghost" size="icon" aria-label={`Editar rol ${role.name}`} onClick={()=>setEditor({role})}><PencilIcon /></Button></TableCell>}</TableRow>)}
  </TableBody></Table></CardContent></Card>
  {editor&&auth.juntaId&&<RolDrawer open onOpenChange={open=>{if(!open)setEditor(null)}} rol={editor.role} juntaId={auth.juntaId} onSaved={()=>{setMessage("Rol guardado");store.reload()}} />}
 </div>
}
