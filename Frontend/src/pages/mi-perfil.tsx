import { useState } from "react"
import { useNavigate } from "react-router"
import { CheckIcon, LockIcon } from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { PasswordInput } from "@/components/password-input"
import { api, changePassword, jsonBody, syncProfile } from "@/lib/api"
import { isPasswordLengthValid, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/lib/password-policy"

export default function MiPerfilPage() {
  const auth = useAuth()
  const navigate = useNavigate()
  const user = auth.session!.user
  const [names, setNames] = useState({firstName:user.firstName,middleName:user.middleName,lastName:user.lastName,secondLastName:user.secondLastName})
  const [password, setPassword] = useState({ actual: "", nueva: "", confirmar: "" })
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const passwordValid = Boolean(password.actual) && isPasswordLengthValid(password.nueva) && password.nueva === password.confirmar
  const initials = user.name.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase()
  return <div className="grid gap-6 px-4 lg:grid-cols-3 lg:px-6">
    <Card className="h-fit"><CardContent className="space-y-4"><div className="flex flex-col items-center gap-2"><Avatar className="size-20"><AvatarFallback>{initials}</AvatarFallback></Avatar><h1 className="text-xl font-semibold">{user.name}</h1><p className="text-muted-foreground">@{user.username}</p><Badge>{user.superadmin ? "Superadministrador" : "Cuenta activa"}</Badge></div>
      <p className="font-medium">Mis juntas y roles</p>{user.superadmin ? <p className="text-sm text-muted-foreground">Acceso general a las juntas de la plataforma.</p> : auth.session!.juntas.map((junta) => <div key={junta.id}><p>{junta.name}</p><p className="text-sm text-muted-foreground">{junta.roles.map((role) => role.name).join(", ")}</p></div>)}
    </CardContent></Card>
    <div className="space-y-6 lg:col-span-2">
      {message && <p role="status" className="text-success">{message}</p>}{error && <p role="alert" className="text-destructive">{error}</p>}
      <Card><CardContent><h2 className="mb-4 text-lg font-semibold">Datos personales</h2><form className="space-y-4" onSubmit={async (event) => {
        event.preventDefault(); if (busy || (!names.firstName.trim() || !names.lastName.trim())) return
        setBusy(true); setMessage(null); setError(null)
        try { await api("/auth/me", { method: "PATCH", body: jsonBody(names) }); await syncProfile(); setMessage("Nombre actualizado") }
        catch (reason) { setError((reason as Error).message) } finally { setBusy(false) }
      }}><div className="grid gap-4 md:grid-cols-2">
        {([{key:"firstName",label:"Primer nombre",required:true},{key:"middleName",label:"Segundo nombre",required:false},{key:"lastName",label:"Primer apellido",required:true},{key:"secondLastName",label:"Segundo apellido",required:false}] as const).map(field=><div key={field.key} className="space-y-2"><Label htmlFor={field.key}>{field.label}</Label><Input id={field.key} required={field.required} maxLength={150} disabled={busy} value={names[field.key]} onChange={e=>setNames({...names,[field.key]:e.target.value})} /></div>)}
        <div className="space-y-2"><Label htmlFor="correo">Correo</Label><Input id="correo" type="email" value={user.email} readOnly /></div>
        <div className="space-y-2"><Label htmlFor="usuario">Nombre de usuario</Label><Input id="usuario" value={user.username} readOnly /></div>
      </div><p className="text-sm text-muted-foreground">Los cambios de correo y nombre de usuario los gestiona un superadministrador.</p><div className="flex justify-end"><Button type="submit" disabled={busy || (!names.firstName.trim() || !names.lastName.trim()) || Object.entries(names).every(([key,value])=>value===user[key as keyof typeof names])}><CheckIcon />Guardar datos</Button></div></form></CardContent></Card>
      <Card><CardContent><h2 className="mb-4 text-lg font-semibold">Cambiar contraseña</h2><form className="space-y-4" onSubmit={async (event) => {
        event.preventDefault(); if (busy || !passwordValid) return
        setBusy(true); setMessage(null); setError(null)
        try { const result = await changePassword(password.actual, password.nueva); navigate("/login", { replace: true, state: { notice: result.message } }) }
        catch (reason) { setError((reason as Error).message) } finally { setBusy(false) }
      }}><div className="grid gap-4 md:grid-cols-2">{([{ id: "actual", label: "Contraseña actual" }, { id: "nueva", label: "Nueva contraseña" }, { id: "confirmar", label: "Confirmar contraseña" }] as const).map((field) => <div key={field.id} className="space-y-2"><Label htmlFor={field.id}>{field.label}</Label><PasswordInput id={field.id} required disabled={busy} value={password[field.id]} onChange={(event) => setPassword((previous) => ({ ...previous, [field.id]: event.target.value }))} showStrength={field.id === "nueva"} confirmationFor={field.id === "confirmar" ? password.nueva : undefined} minLength={field.id === "actual" ? 1 : PASSWORD_MIN_LENGTH} maxLength={PASSWORD_MAX_LENGTH} autoComplete={field.id === "actual" ? "current-password" : "new-password"} /></div>)}</div><div className="flex justify-end"><Button type="submit" disabled={busy || !passwordValid}><LockIcon />Actualizar contraseña</Button></div></form></CardContent></Card>
    </div>
  </div>
}
