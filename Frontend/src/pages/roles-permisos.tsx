import { useState } from "react"
import { PencilIcon, PlusIcon } from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { useRoles } from "@/components/roles-provider"
import { RolDrawer } from "@/components/rol-drawer"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { api, jsonBody, type ApiRole, type Permission } from "@/lib/api"

function AllowedRolesForm({ juntaId, roles, allowedIds, onSaved }: { juntaId: number; roles: ApiRole[]; allowedIds: number[]; onSaved: () => void }) {
  const [selected, setSelected] = useState(allowedIds)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  return <form className="space-y-4" onSubmit={async (event) => {
    event.preventDefault(); setBusy(true); setError(null)
    try { await api(`/juntas/${juntaId}/roles`, { method: "PUT", body: jsonBody({ roleIds: selected }) }); onSaved() }
    catch (reason) { setError((reason as Error).message) } finally { setBusy(false) }
  }}><p className="text-sm text-muted-foreground">Elegí qué roles pueden asignarse en esta junta. Los roles utilizados por miembros no se pueden retirar.</p>
    {roles.map((role) => <label key={role.id} className="flex items-center gap-3 rounded-md border p-3"><Checkbox disabled={busy} checked={selected.includes(role.id)} onCheckedChange={(checked) => setSelected((previous) => checked === true ? [...previous, role.id] : previous.filter((id) => id !== role.id))} /><span>{role.name}</span></label>)}
    {error && <p role="alert" className="text-destructive">{error}</p>}<Button type="submit" disabled={busy}>{busy ? "Guardando…" : "Guardar roles habilitados"}</Button>
  </form>
}
function PermissionForm({ permission, onSaved, onCancel }: { permission: Permission | null; onSaved: () => void; onCancel: () => void }) {
  const [code, setCode] = useState(permission?.code ?? "")
  const [description, setDescription] = useState(permission?.description ?? "")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  return <form className="space-y-4 rounded-lg border p-4" onSubmit={async (event) => {
    event.preventDefault(); setBusy(true); setError(null)
    try { await api(permission ? `/permisos/${permission.id}` : "/permisos", { method: permission ? "PATCH" : "POST", body: jsonBody(permission ? { description: description || null } : { code, description: description || null }) }); onSaved() }
    catch (reason) { setError((reason as Error).message) } finally { setBusy(false) }
  }}><FieldGroup><Field><FieldLabel htmlFor="permission-code">Código del permiso</FieldLabel><Input id="permission-code" required pattern="[a-z][a-z0-9_.-]*" maxLength={60} readOnly={Boolean(permission)} disabled={busy} value={code} onChange={(e) => setCode(e.target.value)} /></Field>
    <Field><FieldLabel htmlFor="permission-description">Descripción del permiso</FieldLabel><Input id="permission-description" maxLength={200} disabled={busy} value={description} onChange={(e) => setDescription(e.target.value)} /></Field></FieldGroup>
    {error && <p role="alert" className="text-destructive">{error}</p>}<div className="flex gap-2"><Button type="submit" disabled={busy || !code}>{busy ? "Guardando…" : "Guardar permiso"}</Button><Button type="button" variant="outline" disabled={busy} onClick={onCancel}>Cancelar</Button></div>
  </form>
}
export default function RolesPermisosPage() {
  const auth = useAuth()
  const store = useRoles()
  const root = Boolean(auth.session?.user.superadmin)
  const [drawer, setDrawer] = useState<{ role: ApiRole | null } | null>(null)
  const [permissionEditor, setPermissionEditor] = useState<{ permission: Permission | null } | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  return <div className="space-y-4 px-4 lg:px-6">
    {message && <p role="status" className="text-success">{message}</p>}
    {store.error && <div role="alert" className="space-y-2"><p className="text-destructive">{store.error}</p><Button onClick={store.reload}>Reintentar</Button></div>}
    <Tabs defaultValue="roles"><TabsList><TabsTrigger value="roles">Roles</TabsTrigger>{root && <><TabsTrigger value="permissions">Permisos</TabsTrigger><TabsTrigger value="allowed">Roles de esta junta</TabsTrigger></>}</TabsList>
      <TabsContent value="roles" className="space-y-4"><div className="flex items-center justify-between gap-2"><p className="text-sm text-muted-foreground">{root ? "Los roles y sus permisos son globales." : "Roles habilitados en la junta seleccionada."}</p>{root && <Button onClick={() => setDrawer({ role: null })}><PlusIcon />Nuevo rol</Button>}</div>
        <Card className="py-0"><CardContent className="p-0"><Table><TableHeader><TableRow><TableHead>Rol</TableHead><TableHead>Código</TableHead><TableHead>Permisos</TableHead>{root && <TableHead>Acciones</TableHead>}</TableRow></TableHeader><TableBody>
          {store.loading ? <TableRow><TableCell colSpan={4} role="status">Cargando roles…</TableCell></TableRow> : store.roles.map((role) => <TableRow key={role.id}><TableCell className="font-medium">{role.name}<p className="text-sm font-normal text-muted-foreground">{role.description}</p></TableCell><TableCell>{role.code}</TableCell><TableCell><div className="flex flex-wrap gap-1">{role.permissions.length ? role.permissions.map((permission) => <Badge key={permission} variant="outline">{permission}</Badge>) : "Sin permisos"}</div></TableCell>{root && <TableCell><Button variant="ghost" size="icon" onClick={() => setDrawer({ role })} aria-label={`Editar rol ${role.name}`}><PencilIcon /></Button></TableCell>}</TableRow>)}
          {!store.loading && !store.roles.length && <TableRow><TableCell colSpan={4}>No hay roles disponibles.</TableCell></TableRow>}
        </TableBody></Table></CardContent></Card>
      </TabsContent>
      {root && <TabsContent value="permissions" className="space-y-4"><Button onClick={() => setPermissionEditor({ permission: null })}><PlusIcon />Nuevo permiso</Button>
        {permissionEditor && <PermissionForm key={permissionEditor.permission?.id ?? "new"} permission={permissionEditor.permission} onCancel={() => setPermissionEditor(null)} onSaved={() => { setPermissionEditor(null); setMessage("Permiso guardado"); store.reload() }} />}
        <Card className="py-0"><CardContent className="p-0"><Table><TableHeader><TableRow><TableHead>Código</TableHead><TableHead>Descripción</TableHead><TableHead>Acciones</TableHead></TableRow></TableHeader><TableBody>{store.permissions.map((permission) => <TableRow key={permission.id}><TableCell>{permission.code}</TableCell><TableCell>{permission.description}</TableCell><TableCell><Button variant="ghost" size="icon" aria-label={`Editar permiso ${permission.code}`} onClick={() => setPermissionEditor({ permission })}><PencilIcon /></Button></TableCell></TableRow>)}</TableBody></Table></CardContent></Card>
      </TabsContent>}
      {root && <TabsContent value="allowed" className="space-y-4">{auth.juntaId && !store.loading ? <AllowedRolesForm key={`${auth.juntaId}:${store.allowedRoles.map((role) => role.id).join(",")}`} juntaId={auth.juntaId} roles={store.roles} allowedIds={store.allowedRoles.map((role) => role.id)} onSaved={() => { setMessage("Roles habilitados actualizados"); store.reload() }} /> : <p>Seleccioná una junta activa para configurar sus roles.</p>}</TabsContent>}
    </Tabs>
    <RolDrawer open={Boolean(drawer)} onOpenChange={(open) => { if (!open) setDrawer(null) }} rol={drawer?.role ?? null} permissions={store.permissions} onSaved={() => { setMessage("Rol guardado"); store.reload() }} />
  </div>
}
