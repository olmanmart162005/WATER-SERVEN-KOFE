import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { PasswordInput } from "@/components/password-input"
import { isPasswordLengthValid, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/lib/password-policy"
import type { Account, ApiRole } from "@/lib/api"

export type UserRow = Omit<Account, "superadmin"> & { superadmin?: boolean; roleIds?: number[]; membershipActive?: boolean }
export type UserEditMode = "create" | "roles" | "account"
export type UserFormValues = { name: string; username: string; email: string; password: string; roleIds: number[]; active: boolean; superadmin: boolean }
function UserForm({ row, mode, roles, onSave, onCancel }: { row: UserRow | null; mode: UserEditMode; roles: ApiRole[]; onSave: (value: UserFormValues) => Promise<void>; onCancel: () => void }) {
  const [form, setForm] = useState<UserFormValues>({ name: row?.name ?? "", username: row?.username ?? "", email: row?.email ?? "", password: "", roleIds: row?.roleIds ?? [], active: row?.active ?? true, superadmin: row?.superadmin ?? false })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const editable = mode !== "roles"
  const valid = mode === "roles" ? form.roleIds.length > 0 : Boolean(form.name.trim() && form.email.trim() && form.username.trim()) && (mode !== "create" || (isPasswordLengthValid(form.password) && form.roleIds.length > 0))
  return <form className="flex min-h-0 flex-1 flex-col" onSubmit={async (event) => {
    event.preventDefault(); if (!valid || busy) return
    setBusy(true); setError(null)
    try { await onSave(form); setForm((previous) => ({ ...previous, password: "" })) }
    catch (reason) { setError((reason as Error).message) } finally { setBusy(false) }
  }}><div className="flex-1 overflow-y-auto px-4 pb-4"><FieldGroup>
    <Field><FieldLabel htmlFor="nombre">Nombre completo</FieldLabel><Input id="nombre" required={editable} maxLength={150} readOnly={!editable} disabled={busy} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
    <Field><FieldLabel htmlFor="correo">Correo</FieldLabel><Input id="correo" type="email" required={editable} maxLength={120} readOnly={!editable} disabled={busy} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
    <Field><FieldLabel htmlFor="usuario">Nombre de usuario</FieldLabel><Input id="usuario" required={editable} pattern="[A-Za-z0-9_.-]{3,50}" maxLength={50} readOnly={!editable} disabled={busy} value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} /></Field>
    {mode !== "account" && <Field><FieldLabel>Roles en esta junta</FieldLabel>{roles.length ? roles.map((role) => <label key={role.id} className="flex items-center gap-3 rounded-md border p-3"><Checkbox disabled={busy} checked={form.roleIds.includes(role.id)} onCheckedChange={(checked) => setForm((previous) => ({ ...previous, roleIds: checked === true ? [...previous.roleIds, role.id] : previous.roleIds.filter((id) => id !== role.id) }))} /><span>{role.name}</span></label>) : <FieldDescription>No hay roles disponibles para asignar con tus permisos.</FieldDescription>}</Field>}
    {mode === "create" && <Field><FieldLabel htmlFor="password">Contraseña temporal</FieldLabel><PasswordInput id="password" required showStrength disabled={busy} autoComplete="new-password" minLength={PASSWORD_MIN_LENGTH} maxLength={PASSWORD_MAX_LENGTH} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /><FieldDescription>La persona deberá cambiar esta contraseña al ingresar por primera vez.</FieldDescription></Field>}
    {mode === "account" && <><Field orientation="horizontal"><FieldLabel htmlFor="global-active">Cuenta global activa</FieldLabel><Switch id="global-active" disabled={busy} checked={form.active} onCheckedChange={(active) => setForm({ ...form, active })} /></Field><Field orientation="horizontal"><FieldLabel htmlFor="global-admin">Superadministrador</FieldLabel><Switch id="global-admin" disabled={busy} checked={form.superadmin} onCheckedChange={(superadmin) => setForm({ ...form, superadmin })} /></Field><FieldDescription>Estos cambios afectan la cuenta en toda la plataforma y revocan sus sesiones.</FieldDescription></>}
    {error && <FieldDescription role="alert" className="text-destructive">{error}</FieldDescription>}
  </FieldGroup></div><DrawerFooter className="flex-row justify-between border-t"><Button type="button" variant="outline" disabled={busy} onClick={onCancel}>Cancelar</Button><Button type="submit" disabled={!valid || busy}>{busy ? "Guardando…" : mode === "create" ? "Registrar usuario" : "Guardar cambios"}</Button></DrawerFooter></form>
}
export function UsuarioDrawer({ open, onOpenChange, usuario, mode, roles, onGuardar }: { open: boolean; onOpenChange: (open: boolean) => void; usuario: UserRow | null; mode: UserEditMode; roles: ApiRole[]; onGuardar: (value: UserFormValues) => Promise<void> }) {
  return <Drawer open={open} onOpenChange={onOpenChange} direction="right"><DrawerContent className="data-[vaul-drawer-direction=right]:w-full data-[vaul-drawer-direction=right]:sm:max-w-md"><DrawerHeader><DrawerTitle>{mode === "create" ? "Nuevo usuario" : mode === "roles" ? "Asignar roles" : "Editar cuenta global"}</DrawerTitle><DrawerDescription>{mode === "account" ? "Actualizá los datos globales de la cuenta." : "Administrá el acceso dentro de la junta seleccionada."}</DrawerDescription></DrawerHeader><UserForm row={usuario} mode={mode} roles={roles} onSave={async (value) => { await onGuardar(value); onOpenChange(false) }} onCancel={() => onOpenChange(false)} /></DrawerContent></Drawer>
}
