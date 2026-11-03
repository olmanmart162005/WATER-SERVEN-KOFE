import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { api, jsonBody, type ApiRole, type Permission } from "@/lib/api"

function RoleForm({ role, permissions, onSaved, onCancel }: { role: ApiRole | null; permissions: Permission[]; onSaved: () => void; onCancel: () => void }) {
  const [id, setId] = useState(role?.id)
  const [code, setCode] = useState(role?.code ?? "")
  const [name, setName] = useState(role?.name ?? "")
  const [description, setDescription] = useState(role?.description ?? "")
  const [selected, setSelected] = useState<number[]>(permissions.filter((p) => role?.permissions.includes(p.code)).map((p) => p.id))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  return <form className="flex min-h-0 flex-1 flex-col" onSubmit={async (event) => {
    event.preventDefault(); if (busy) return
    setBusy(true); setError(null)
    let savedId = id
    try {
      const body = jsonBody({ code, name, description: description || null })
      const saved = await api<{ id: number }>(id ? `/roles/${id}` : "/roles", { method: id ? "PUT" : "POST", body })
      savedId = saved.id; setId(saved.id)
      await api(`/roles/${saved.id}/permisos`, { method: "PUT", body: jsonBody({ permissionIds: selected }) })
      onSaved()
    } catch (reason) { setError(`${savedId ? "El rol ya existe. Revisá los cambios y reintentá guardar sus permisos. " : ""}${(reason as Error).message}`) }
    finally { setBusy(false) }
  }}><div className="flex-1 overflow-y-auto px-4 pb-4"><FieldGroup>
    <Field><FieldLabel htmlFor="role-code">Código del rol</FieldLabel><Input id="role-code" required maxLength={30} pattern="[A-Za-z][A-Za-z0-9_.-]*" disabled={busy} value={code} onChange={(e) => setCode(e.target.value)} /></Field>
    <Field><FieldLabel htmlFor="role-name">Nombre del rol</FieldLabel><Input id="role-name" required maxLength={60} disabled={busy} value={name} onChange={(e) => setName(e.target.value)} /></Field>
    <Field><FieldLabel htmlFor="role-description">Descripción</FieldLabel><Textarea id="role-description" maxLength={200} disabled={busy} value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
    <Field><FieldLabel>Permisos globales</FieldLabel><FieldDescription>Los cambios afectan a todas las juntas que utilizan este rol.</FieldDescription>
      {permissions.map((permission) => <label key={permission.id} className="flex items-start gap-3 rounded-md border p-3"><Checkbox disabled={busy} checked={selected.includes(permission.id)} onCheckedChange={(checked) => setSelected((previous) => checked ? [...previous, permission.id] : previous.filter((p) => p !== permission.id))} /><span className="text-sm"><span className="block font-medium">{permission.code}</span>{permission.description}</span></label>)}
    </Field>{error && <FieldDescription role="alert" className="text-destructive">{error}</FieldDescription>}
  </FieldGroup></div><DrawerFooter className="flex-row justify-between border-t"><Button type="button" variant="outline" disabled={busy} onClick={onCancel}>Cancelar</Button><Button type="submit" disabled={busy || !code.trim() || !name.trim()}>{busy ? "Guardando…" : "Guardar rol"}</Button></DrawerFooter></form>
}
export function RolDrawer({ open, onOpenChange, rol, permissions, onSaved }: { open: boolean; onOpenChange: (value: boolean) => void; rol: ApiRole | null; permissions: Permission[]; onSaved: () => void }) {
  return <Drawer open={open} onOpenChange={onOpenChange} direction="right"><DrawerContent className="data-[vaul-drawer-direction=right]:w-full data-[vaul-drawer-direction=right]:sm:max-w-lg"><DrawerHeader><DrawerTitle>{rol ? "Editar rol" : "Nuevo rol"}</DrawerTitle><DrawerDescription>Administración global de roles y permisos.</DrawerDescription></DrawerHeader><RoleForm key={rol?.id ?? "new"} role={rol} permissions={permissions} onSaved={() => { onSaved(); onOpenChange(false) }} onCancel={() => onOpenChange(false)} /></DrawerContent></Drawer>
}
