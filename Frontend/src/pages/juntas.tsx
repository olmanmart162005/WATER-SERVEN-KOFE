import { useState } from "react"
import { Link, useNavigate } from "react-router"
import { useAuth } from "@/components/auth-provider"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { logout } from "@/lib/api"

export default function JuntasPage() {
  const auth = useAuth()
  const navigate = useNavigate()
  const [search, setSearch] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  return <div className="min-h-svh bg-background">
    <header className="flex items-center justify-between gap-3 border-b px-6 py-4"><Link to="/juntas" className="font-semibold">Water Seven</Link><div className="flex items-center gap-3"><span className="text-sm">{auth.session?.user.name}</span><Button variant="outline" disabled={busy} onClick={async () => { setBusy(true); setError(null); try { await logout(); navigate("/login", { replace: true }) } catch (reason) { setError((reason as Error).message) } finally { setBusy(false) } }}>Cerrar sesión</Button></div></header>
    <main className="mx-auto max-w-5xl space-y-6 p-6"><h1 className="text-3xl font-semibold">Mis juntas</h1><p className="text-muted-foreground">Seleccioná la junta con la que vas a trabajar.</p>
      <Input aria-label="Buscar junta" placeholder="Buscar junta" value={search} onChange={(event) => setSearch(event.target.value)} />
      {(error || auth.error) && <p role="alert" className="text-destructive">{error || auth.error}</p>}
      {auth.error && <Button onClick={auth.reloadJuntas}>Reintentar</Button>}
      {auth.contextLoading ? <p role="status">Cargando juntas…</p> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{auth.juntas.filter((j) => j.name.toLowerCase().includes(search.toLowerCase())).map((junta) => <Card key={junta.id}>
        <CardHeader><CardTitle>{junta.name}</CardTitle><CardDescription><Badge variant={junta.active ? "default" : "secondary"}>{junta.active ? "Activa" : "Inactiva"}</Badge></CardDescription></CardHeader>
        <CardContent><Button disabled={!junta.active} onClick={() => {
          auth.selectJunta(junta.id)
          const canReadUsers = auth.session?.user.superadmin || auth.session?.juntas.find((j) => j.id === junta.id)?.permissions.includes("usuarios.ver")
          navigate(`${canReadUsers ? "/usuarios" : "/mi-perfil"}?junta=${junta.id}`)
        }}>Entrar a {junta.name}</Button></CardContent>
      </Card>)}</div>}
      {!auth.contextLoading && !auth.error && auth.juntas.length === 0 && <p>No tenés juntas activas asignadas. Consultá a un administrador.</p>}
      <Button asChild variant="link"><Link to="/mi-perfil">Mi perfil</Link></Button>
    </main>
  </div>
}
