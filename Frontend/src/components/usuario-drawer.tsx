import { ErrorCampo, ErrorServidor, useErrorServidor } from "@/components/error-campo"
import { useConfirmarDescarte } from "@/components/descartar-cambios"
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
import { errorCorreo, errorDni, errorUsuario } from "@/lib/validaciones"

export type UserRow = Omit<Account, "superadmin"> & { superadmin?: boolean; roleIds?: number[] }
export type UserEditMode = "create" | "roles" | "account"
export type UserFormValues = { dni: string; firstName: string; middleName: string; lastName: string; secondLastName: string; username: string; email: string; password: string; roleIds: number[]; active: boolean }
function UserForm({ row, mode, roles, onSave, onCancel }: { row: UserRow | null; mode: UserEditMode; roles: ApiRole[]; onSave: (value: UserFormValues) => Promise<void>; onCancel: () => void }) {
  const [form, setForm] = useState<UserFormValues>({ dni: "", firstName: row?.firstName ?? "", middleName: row?.middleName ?? "", lastName: row?.lastName ?? "", secondLastName: row?.secondLastName ?? "", username: row?.username ?? "", email: row?.email ?? "", password: "", roleIds: (row?.roleIds ?? []).filter(id => roles.some(role => role.id === id)), active: row?.active ?? true })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const servidor = useErrorServidor()
  const editable = mode !== "roles"
  const valid = mode === "roles" ? form.roleIds.length > 0 : Boolean(form.firstName.trim() && form.lastName.trim() && form.email.trim() && form.username.trim()) && !errorCorreo(form.email) && !errorUsuario(form.username) && (mode === "create" ? /^\d{13}$/.test(form.dni) && isPasswordLengthValid(form.password) && form.roleIds.length > 0 : !form.dni || /^\d{13}$/.test(form.dni))
  return <form className="flex min-h-0 flex-1 flex-col" {...servidor.propsFormulario} onSubmit={async (event) => {
    event.preventDefault(); if (!valid || busy) return
    setBusy(true); setError(null); servidor.limpiar()
    try { await onSave(form); setForm((previous) => ({ ...previous, password: "" })) }
    catch (reason) { if (!servidor.tratar(reason)) setError((reason as Error).message) } finally { setBusy(false) }
  }}><ErrorServidor valor={servidor.valor}><div className="flex-1 overflow-y-auto px-4 pb-4"><FieldGroup>
    {editable && <Field><FieldLabel htmlFor="usuario-dni">DNI</FieldLabel><Input id="usuario-dni" aria-invalid={Boolean(errorDni(form.dni))} inputMode="numeric" pattern="[0-9]{13}" maxLength={13} required={mode==="create"} disabled={busy} value={form.dni} onChange={e=>setForm({...form,dni:e.target.value})}/>{errorDni(form.dni) && <FieldDescription id="usuario-dni-error" role="alert" className="text-destructive">{errorDni(form.dni)}</FieldDescription>}<ErrorCampo campo="dni"/><FieldDescription>{mode==="create" ? "13 dígitos, sin guiones." : `Actual: ${row?.dni ?? "oculto"}. Deja vacío para conservarlo o escribe los 13 dígitos para corregirlo.`}</FieldDescription></Field>}
    {([{key:"firstName",label:"Primer nombre",required:true},{key:"middleName",label:"Segundo nombre",required:false},{key:"lastName",label:"Primer apellido",required:true},{key:"secondLastName",label:"Segundo apellido",required:false}] as const).map(field => <Field key={field.key}><FieldLabel htmlFor={field.key}>{field.label}</FieldLabel><Input id={field.key} required={editable && field.required} maxLength={150} readOnly={!editable} disabled={busy} value={form[field.key]} onChange={e=>setForm({...form,[field.key]:e.target.value})} /></Field>)}
    <Field><FieldLabel htmlFor="correo">Correo</FieldLabel><Input id="correo" aria-invalid={editable && Boolean(errorCorreo(form.email))} type="email" required={editable} maxLength={120} readOnly={!editable} disabled={busy} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />{editable && errorCorreo(form.email) && <FieldDescription id="correo-error" role="alert" className="text-destructive">{errorCorreo(form.email)}</FieldDescription>}<ErrorCampo campo="email" /></Field>
    <Field><FieldLabel htmlFor="usuario">Nombre de usuario</FieldLabel><Input id="usuario" aria-invalid={editable && Boolean(errorUsuario(form.username))} required={editable} pattern="[A-Za-z0-9_.-]{3,50}" maxLength={50} readOnly={!editable} disabled={busy} value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />{editable && errorUsuario(form.username) && <FieldDescription id="usuario-error" role="alert" className="text-destructive">{errorUsuario(form.username)}</FieldDescription>}<ErrorCampo campo="username" /></Field>
    {mode !== "account" && <Field><FieldLabel>Roles en esta junta</FieldLabel>{roles.length ? roles.map((role) => <label key={role.id} className="flex items-center gap-3 rounded-md border p-3"><Checkbox disabled={busy} checked={form.roleIds.includes(role.id)} onCheckedChange={(checked) => setForm((previous) => ({ ...previous, roleIds: checked === true ? [...previous.roleIds, role.id] : previous.roleIds.filter((id) => id !== role.id) }))} /><span>{role.name}</span></label>) : <FieldDescription>No hay roles disponibles para asignar con tus permisos.</FieldDescription>}</Field>}
    {mode === "create" && <Field><FieldLabel htmlFor="password">Contraseña temporal</FieldLabel><PasswordInput id="password" required showStrength disabled={busy} autoComplete="new-password" minLength={PASSWORD_MIN_LENGTH} maxLength={PASSWORD_MAX_LENGTH} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /><FieldDescription>La persona deberá cambiar esta contraseña al ingresar por primera vez.</FieldDescription></Field>}
    {mode === "account" && <><Field orientation="horizontal"><FieldLabel htmlFor="global-active">Cuenta activa</FieldLabel><Switch id="global-active" disabled={busy} checked={form.active} onCheckedChange={(active) => setForm({ ...form, active })} /></Field><FieldDescription>Esta cuenta pertenece a una sola junta. Los cambios cierran sus sesiones.</FieldDescription></>}
    {error && <FieldDescription role="alert" className="text-destructive">{error}</FieldDescription>}
  </FieldGroup></div></ErrorServidor><DrawerFooter className="flex-row justify-between border-t"><Button type="button" variant="outline" disabled={busy} onClick={onCancel}>Cancelar</Button><Button type="submit" disabled={!valid || busy}>{busy ? "Guardando…" : mode === "create" ? "Registrar usuario" : "Guardar cambios"}</Button></DrawerFooter></form>
}
export function UsuarioDrawer({ open, onOpenChange, usuario, mode, roles, onGuardar }: { open: boolean; onOpenChange: (open: boolean) => void; usuario: UserRow | null; mode: UserEditMode; roles: ApiRole[]; onGuardar: (value: UserFormValues) => Promise<void> }) {
  const descarte = useConfirmarDescarte(onOpenChange)
  return <Drawer open={open} onOpenChange={descarte.onOpenChange} direction="right">{descarte.dialogo}<DrawerContent {...descarte.propsContenido} className="data-[vaul-drawer-direction=right]:w-full data-[vaul-drawer-direction=right]:sm:max-w-md"><DrawerHeader><DrawerTitle>{mode === "create" ? "Nuevo usuario" : mode === "roles" ? "Asignar roles" : "Editar cuenta"}</DrawerTitle><DrawerDescription>{mode === "account" ? "Actualiza los datos de la cuenta." : "Administra el acceso dentro de la junta seleccionada."}</DrawerDescription></DrawerHeader><UserForm row={usuario} mode={mode} roles={roles} onSave={async (value) => { await onGuardar(value); onOpenChange(false) }} onCancel={() => descarte.onOpenChange(false)} /></DrawerContent></Drawer>
}
