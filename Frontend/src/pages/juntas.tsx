import { useState } from "react"
import { Link, useNavigate } from "react-router"
import { useAuth } from "@/components/auth-provider"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { JuntaDrawer } from "@/components/junta-drawer"
import { api, jsonBody } from "@/lib/api"
import { logout } from "@/lib/api"

export default function JuntasPage() {
  const auth = useAuth()
  const navigate = useNavigate()
  const [search, setSearch] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [message,setMessage]=useState<string|null>(null)
  const [editor,setEditor]=useState<{id:number|null;modo:"datos"|"configuracion"}|null>(null)
  const root=Boolean(auth.session?.user.superadmin)
  async function cambiarEstado(id:number,activa:boolean){
    if(busy)return
    setBusy(true);setError(null);setMessage(null)
    try{await api(`/juntas/${id}/estado`,{method:"PATCH",body:jsonBody({activa})});auth.reloadJuntas();setMessage("Estado de junta actualizado")}
    catch(reason){setError((reason as Error).message)}finally{setBusy(false)}
  }
  return <div className="min-h-svh bg-background">
    <header className="flex items-center justify-between gap-3 border-b px-6 py-4"><Link to="/juntas" className="font-semibold">Water Seven</Link><div className="flex items-center gap-3"><span className="text-sm">{auth.session?.user.name}</span><Button variant="outline" disabled={busy} onClick={async () => { setBusy(true); setError(null); try { await logout(); navigate("/login", { replace: true }) } catch (reason) { setError((reason as Error).message) } finally { setBusy(false) } }}>Cerrar sesión</Button></div></header>
    <main className="mx-auto max-w-5xl space-y-6 p-6"><h1 className="text-3xl font-semibold">Mis juntas</h1><p className="text-muted-foreground">Seleccioná la junta con la que vas a trabajar.</p>
      <div className="flex items-center gap-3">{root && <Button onClick={()=>{setMessage(null);setEditor({id:null,modo:"datos"})}}>Nueva junta</Button>}<Input aria-label="Buscar junta" placeholder="Buscar junta" value={search} onChange={(event) => setSearch(event.target.value)} /></div>
      {message && <p role="status" className="text-success">{message}</p>}
      {(error || auth.error) && <p role="alert" className="text-destructive">{error || auth.error}</p>}
      {auth.error && <Button onClick={auth.reloadJuntas}>Reintentar</Button>}
      {auth.contextLoading ? <p role="status">Cargando juntas…</p> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{auth.juntas.filter((j) => j.name.toLowerCase().includes(search.toLowerCase())).map((junta) => <Card key={junta.id}>
        <CardHeader><CardTitle>{junta.name}</CardTitle><CardDescription><Badge variant={junta.active ? "default" : "secondary"}>{junta.active ? "Activa" : "Inactiva"}</Badge></CardDescription></CardHeader>
        <CardContent className="flex flex-col gap-2"><Button disabled={!junta.active} onClick={() => {
          auth.selectJunta(junta.id)
          const canReadUsers = auth.session?.user.superadmin || auth.session?.juntas.find((j) => j.id === junta.id)?.permissions.includes("usuarios.ver")
          navigate(`${canReadUsers ? "/usuarios" : "/mi-perfil"}?junta=${junta.id}`)
        }}>Entrar a {junta.name}</Button>
        {junta.active && (root || auth.session?.juntas.find(j=>j.id===junta.id)?.permissions.includes("juntas.editar")) && <>
          <Button variant="outline" aria-label={`Editar ${junta.name}`} onClick={()=>{setMessage(null);setEditor({id:junta.id,modo:"datos"})}}>Editar datos</Button>
          <Button variant="outline" aria-label={`Configurar ${junta.name}`} onClick={()=>{setMessage(null);setEditor({id:junta.id,modo:"configuracion"})}}>Configurar</Button>
        </>}
        {root && <Button variant="outline" disabled={busy || junta.id===auth.session?.user.juntaId} aria-label={`${junta.active?"Desactivar":"Activar"} ${junta.name}`} onClick={()=>void cambiarEstado(junta.id,!junta.active)}>{junta.active?"Desactivar":"Activar"}</Button>}
        </CardContent>
      </Card>)}</div>}
      {!auth.contextLoading && !auth.error && auth.juntas.length === 0 && <p>No tenés juntas activas asignadas. Consultá a un administrador.</p>}
      <Button asChild variant="link"><Link to="/mi-perfil">Mi perfil</Link></Button>
      {editor && <JuntaDrawer key={`${editor.id}:${editor.modo}`} open onOpenChange={open=>{if(!open)setEditor(null)}} juntaId={editor.id} modo={editor.modo} onSaved={()=>{auth.reloadJuntas();setMessage(editor.id?"Cambios guardados":"Junta creada")}}/>}
    </main>
  </div>
}
