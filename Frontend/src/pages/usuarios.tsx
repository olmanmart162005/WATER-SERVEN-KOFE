import { useState } from "react"
import { EllipsisVerticalIcon, PlusIcon, SearchIcon } from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { useRoles } from "@/components/roles-provider"
import { UsuarioDrawer, type UserEditMode, type UserRow } from "@/components/usuario-drawer"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useApiResource } from "@/hooks/use-api-resource"
import { api, jsonBody } from "@/lib/api"

export default function UsuariosPage() {
  const auth = useAuth()
  const roles = useRoles()
  const root = Boolean(auth.session?.user.superadmin)
  const [view, setView] = useState("members")
  const [search, setSearch] = useState("")
  const [paging, setPaging] = useState({ key: "", offset: 0 })
  const [editor, setEditor] = useState<{ row: UserRow | null; mode: UserEditMode; juntaId: number | null } | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const globalView = root && view === "global"
  const contextKey = `${auth.identityKey}:${auth.juntaId}:${globalView}`
  const offset = paging.key === contextKey ? paging.offset : 0
  const path = globalView ? `/usuarios?limit=25&offset=${offset}` : auth.juntaId ? `/juntas/${auth.juntaId}/usuarios?limit=25&offset=${offset}` : null
  const resource = useApiResource<UserRow[]>(path, auth.identityKey)
  const rows = resource.data ?? []
  const filter = search.toLowerCase()
  const filtered = rows.filter((row) => [row.name, row.email, row.username].some((value) => value.toLowerCase().includes(filter)))
  const assignable = roles.allowedRoles.filter((role) => role.active && (root || role.code !== "superadmin"))
  const canAssign = Boolean(auth.juntaId && auth.can("usuarios.asignar_roles") && auth.can("roles.ver"))
  const open = (mode: UserEditMode, row: UserRow | null = null) => { setEditor({ row, mode, juntaId: auth.juntaId }); setError(null) }
  const reload = () => { resource.reload(); roles.reload() }
  const toggleAccountState = async (row: UserRow) => {
    const juntaId = auth.juntaId
    if (!juntaId || busy || !window.confirm(`${row.active ? "Desactivar" : "Activar"} el acceso de ${row.username} en esta junta?`)) return
    setBusy(true); setError(null); setMessage(null)
    try { await api(`/juntas/${juntaId}/usuarios/${row.id}/estado`, { method: "PATCH", body: jsonBody({ active: !row.active }) }); setMessage("Estado de cuenta actualizado"); resource.reload() }
    catch (reason) { setError((reason as Error).message) } finally { setBusy(false) }
  }
  return <div className="space-y-4 px-4 lg:px-6">
    {root && <Tabs value={view} onValueChange={(value) => { setView(value); setSearch(""); setEditor(null) }}><TabsList><TabsTrigger value="members">Usuarios de esta junta</TabsTrigger><TabsTrigger value="global">Todas las cuentas</TabsTrigger></TabsList></Tabs>}
    <div className="flex flex-wrap items-center gap-2"><InputGroup className="min-w-48 flex-1 sm:max-w-sm"><InputGroupAddon><SearchIcon /></InputGroupAddon><InputGroupInput aria-label="Buscar usuarios en esta página" placeholder="Buscar en esta página" value={search} onChange={(e) => setSearch(e.target.value)} /></InputGroup><span className="ml-auto text-sm text-muted-foreground">{filtered.length} usuarios en esta página</span>
      {auth.can("usuarios.crear") && canAssign && <Button disabled={busy || roles.loading} onClick={() => open("create")}><PlusIcon />Nuevo usuario</Button>}
    </div>
    {message && <p role="status" className="text-success">{message}</p>}{(error || resource.error || roles.error) && <div role="alert" className="space-y-2"><p className="text-destructive">{error || resource.error || roles.error}</p><Button variant="outline" onClick={reload}>Reintentar</Button></div>}
    {!globalView && !auth.juntaId && <p>Seleccioná una junta activa para consultar sus usuarios.</p>}
    <Card className="py-0"><CardContent className="p-0"><Table><TableHeader><TableRow><TableHead>Usuario</TableHead><TableHead>Nombre de usuario</TableHead><TableHead>{globalView ? "Perfil" : "Roles"}</TableHead><TableHead>{"Estado de cuenta"}</TableHead><TableHead>Acciones</TableHead></TableRow></TableHeader><TableBody>
      {resource.loading ? <TableRow><TableCell colSpan={5} role="status">Cargando usuarios…</TableCell></TableRow> : filtered.map((row) => {
        const own = row.id === auth.session?.user.id
        const editable = root || (!own && !row.superadmin)
        const memberActions = !globalView && editable && (canAssign || auth.can("usuarios.editar"))
        return <TableRow key={row.id}><TableCell><div className="flex items-center gap-3"><Avatar><AvatarFallback>{row.name.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</AvatarFallback></Avatar><div><p className="font-medium">{row.name}</p><p className="text-xs text-muted-foreground">{row.email}</p></div></div></TableCell><TableCell>{row.username}</TableCell>
          <TableCell><div className="flex flex-wrap gap-1">{globalView ? <Badge variant="outline">{row.superadmin ? "Superadministrador" : "Usuario"}</Badge> : row.roleIds?.map((id) => <Badge key={id} variant="outline">{roles.roles.find((role) => role.id === id)?.name ?? `Rol #${id}`}</Badge>)}</div></TableCell>
          <TableCell><Badge variant={row.active ? "default" : "secondary"}>{row.active ? "Activa" : "Inactiva"}</Badge></TableCell>
          <TableCell>{(globalView || memberActions) && <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" disabled={busy} aria-label={`Acciones de ${row.username}`}><EllipsisVerticalIcon /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">
            {globalView && <DropdownMenuItem onSelect={() => open("account", row)}>Editar cuenta</DropdownMenuItem>}
            {!globalView && canAssign && editable && <DropdownMenuItem onSelect={() => open("roles", row)}>{"Editar roles"}</DropdownMenuItem>}
            {!globalView && editable && auth.can("usuarios.editar") && <DropdownMenuItem onSelect={() => open("account", row)}>Editar datos</DropdownMenuItem>}
            {!globalView && editable && auth.can("usuarios.editar") && <DropdownMenuItem onSelect={() => { void toggleAccountState(row) }}>{row.active ? "Desactivar acceso" : "Activar acceso"}</DropdownMenuItem>}
          </DropdownMenuContent></DropdownMenu>}</TableCell>
        </TableRow>
      })}
      {!resource.loading && !filtered.length && <TableRow><TableCell colSpan={5}>No se encontraron usuarios.</TableCell></TableRow>}
    </TableBody></Table></CardContent></Card>
    <div className="flex items-center justify-end gap-3"><Button variant="outline" disabled={resource.loading || offset === 0} onClick={() => setPaging({ key: contextKey, offset: Math.max(0, offset - 25) })}>Anterior</Button><span className="text-sm">Página {Math.floor(offset / 25) + 1}</span><Button variant="outline" disabled={resource.loading || rows.length < 25} onClick={() => setPaging({ key: contextKey, offset: offset + 25 })}>Siguiente</Button></div>
    {editor && editor.juntaId === auth.juntaId && <UsuarioDrawer key={`${contextKey}:${editor.mode}:${editor.row?.id ?? "new"}`} open onOpenChange={(value) => { if (!value) setEditor(null) }} usuario={editor.row} mode={editor.mode} roles={assignable} onGuardar={async (value) => {
      if (editor.mode === "create") await api(`/juntas/${editor.juntaId}/usuarios`, { method: "POST", body: jsonBody({ ...(value.dni ? {dni:value.dni} : {}), firstName: value.firstName, middleName: value.middleName, lastName: value.lastName, secondLastName: value.secondLastName, username: value.username, email: value.email, password: value.password, roleIds: value.roleIds }) })
      else if (editor.mode === "roles") await api(`/juntas/${editor.juntaId}/usuarios/${editor.row!.id}/roles`, { method: "PUT", body: jsonBody({ roleIds: value.roleIds }) })
      else await api(globalView ? `/usuarios/${editor.row!.id}` : `/juntas/${editor.juntaId}/usuarios/${editor.row!.id}`, { method: "PATCH", body: jsonBody({ ...(value.dni ? {dni:value.dni} : {}), firstName: value.firstName, middleName: value.middleName, lastName: value.lastName, secondLastName: value.secondLastName, username: value.username, email: value.email, active: value.active }) })
      setMessage(editor.mode === "create" ? "Usuario registrado. Deberá cambiar su contraseña en el primer ingreso." : "Cambios guardados")
      reload()
    }} />}
  </div>
}
