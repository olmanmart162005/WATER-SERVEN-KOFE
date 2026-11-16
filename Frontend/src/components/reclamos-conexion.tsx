import * as React from "react"
import { MessageSquareIcon, PlusIcon } from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { EstadoVacio } from "@/components/estado-vacio"
import { EstadoModulo } from "@/components/modulo-estado"
import { GestionarReclamoDrawer, NuevoReclamoDrawer } from "@/components/reclamo-drawers"
import { PiePaginacion } from "@/components/cobros/bloques"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Field, FieldLabel } from "@/components/ui/field"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useOperacion } from "@/hooks/use-abonados-api"
import { categoriasReclamo, estadosReclamo, reclamosRespuestaSchema, reclamoSchema, tiposReclamo, type ReclamoApi } from "@/lib/modulos/contratos-reclamos"
import { api } from "@/lib/api"
import { fechaHora } from "@/lib/modulos/formato"

export function ReclamosConexion({ conexionId, codigo }: { conexionId: number; codigo: string }) {
  const auth = useAuth()
  return <PanelReclamos key={`${auth.identityKey}:${auth.juntaId}:${conexionId}`} conexionId={conexionId} codigo={codigo} />
}
function PanelReclamos({ conexionId, codigo }: { conexionId: number; codigo: string }) {
  const auth = useAuth()
  const [pagina, setPagina] = React.useState(0)
  const [porPagina, setPorPagina] = React.useState(8)
  const [q, setQ] = React.useState("")
  const [filtros, setFiltros] = React.useState({ categoria: "todos", tipo: "todos", estado: "todos", desde: "", hasta: "" })
  const [seleccion, setSeleccion] = React.useState<{ modo: "nuevo" | "editar" | "ver"; item: ReclamoApi | null; key: number } | null>(null)
  const [abierto, setAbierto] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [cargando, setCargando] = React.useState(false)
  const controller = React.useRef<AbortController | null>(null)
  React.useEffect(() => () => controller.current?.abort(), [])
  const base = `/juntas/${auth.juntaId}/reclamos`
  const lista = useOperacion("reclamos.ver", "/reclamos", reclamosRespuestaSchema, { conexionId, q: q.trim() || undefined, ...Object.fromEntries(Object.entries(filtros).map(([k,v]) => [k, v === "todos" || v === "" ? undefined : v])), limit: porPagina, offset: pagina * porPagina })
  async function abrir(modo: "nuevo" | "editar" | "ver", id?: number) {
    if (cargando) return
    setError(null)
    if (modo === "nuevo") { setSeleccion({ modo, item: null, key: Date.now() }); setAbierto(true); return }
    const abort = new AbortController(); controller.current?.abort(); controller.current = abort; setCargando(true)
    try {
      const item = reclamoSchema.parse(await api(`${base}/${id}`, { signal: abort.signal }))
      if (!abort.signal.aborted) { setSeleccion({ modo, item, key: Date.now() }); setAbierto(true) }
    } catch (reason) { if (!abort.signal.aborted) setError(reason instanceof Error ? reason.message : "No se pudo abrir el reclamo.") }
    finally { if (!abort.signal.aborted) setCargando(false) }
  }
  const catalogos = [{ key: "categoria", label: "Categoría", valores: categoriasReclamo }, { key: "tipo", label: "Tipo de problema", valores: tiposReclamo }, { key: "estado", label: "Estado", valores: estadosReclamo }] as const
  return <div className="flex flex-col gap-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold">Reclamos</h2>{auth.can("reclamos.crear") && <Button onClick={() => void abrir("nuevo")}><PlusIcon /> Nuevo reclamo</Button>}</div>
    {error && <p role="alert" className="text-destructive">{error} Intentá abrir el reclamo de nuevo.</p>}
    {auth.can("reclamos.ver") && <div className="flex flex-wrap items-end gap-3">
        <Field className="w-full sm:w-56"><FieldLabel htmlFor="reclamos-q">Buscar reclamos</FieldLabel><Input id="reclamos-q" maxLength={100} value={q} onChange={e => { setQ(e.target.value); setPagina(0) }} /></Field>
        {catalogos.map(({key,label,valores}) => <Field key={key} className="w-full sm:w-44"><FieldLabel htmlFor={`filtro-${key}`}>{label}</FieldLabel><Select value={filtros[key]} onValueChange={v => { setFiltros(f => ({...f,[key]:v})); setPagina(0) }}><SelectTrigger id={`filtro-${key}`} className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="todos">Todos</SelectItem>{Object.entries(valores).map(([v,t]) => <SelectItem key={v} value={v}>{t}</SelectItem>)}</SelectContent></Select></Field>)}
        {(["desde","hasta"] as const).map(key => <Field key={key} className="w-full sm:w-44"><FieldLabel htmlFor={`reclamos-${key}`}>{key === "desde" ? "Desde" : "Hasta"}</FieldLabel><Input id={`reclamos-${key}`} type="date" value={filtros[key]} onChange={e => { setFiltros(f => ({...f,[key]:e.target.value})); setPagina(0) }} /></Field>)}
      </div>}
    <EstadoModulo origen={lista.origen} error={lista.error} nombre="los reclamos" onReintentar={lista.reload}>
      {lista.data && <>
        <p className="text-sm text-muted-foreground">Toda la junta: {lista.data.resumen.abiertos} abiertos · {lista.data.resumen.enProceso} en proceso · {lista.data.resumen.resueltos} resueltos · {lista.data.resumen.rechazados} rechazados</p>
        <Card><CardHeader><CardTitle>{lista.data.total} reclamos de esta conexión</CardTitle></CardHeader><CardContent className="px-0">
          {lista.data.items.length === 0 ? <EstadoVacio icono={MessageSquareIcon} titulo="Sin reclamos" descripcion="Esta conexión no tiene reclamos que coincidan con los filtros." /> : <Table aria-busy={lista.actualizando}><TableHeader><TableRow><TableHead className="pl-6">Fecha</TableHead><TableHead>Categoría / problema</TableHead><TableHead>Descripción</TableHead><TableHead>Estado</TableHead><TableHead className="pr-6">Acciones</TableHead></TableRow></TableHeader><TableBody>{lista.data.items.map(r => <TableRow key={r.reclamoId}><TableCell className="pl-6">{fechaHora(r.fecha)}</TableCell><TableCell>{categoriasReclamo[r.categoria]} · {tiposReclamo[r.tipo]}</TableCell><TableCell className="max-w-64 truncate">{r.descripcion}</TableCell><TableCell><Badge variant={r.estado === "resuelto" ? "default" : r.estado === "en_proceso" ? "secondary" : "outline"}>{estadosReclamo[r.estado]}</Badge></TableCell><TableCell className="pr-6"><div className="flex gap-2"><Button variant="outline" disabled={cargando} aria-label={`Ver reclamo #${r.reclamoId}`} onClick={() => void abrir("ver", r.reclamoId)}>Ver</Button>{auth.can("reclamos.crear") && r.estado === "abierto" && <Button variant="outline" disabled={cargando} aria-label={`Editar reclamo #${r.reclamoId}`} onClick={() => void abrir("editar", r.reclamoId)}>Editar</Button>}</div></TableCell></TableRow>)}</TableBody></Table>}
          <PiePaginacion total={lista.data.total} pagina={pagina} porPagina={porPagina} nombre="reclamos" onPagina={setPagina} onPorPagina={setPorPagina} />
        </CardContent></Card>
      </>}
    </EstadoModulo>
    {seleccion && (seleccion.modo === "ver" && seleccion.item ? <GestionarReclamoDrawer key={seleccion.key} open={abierto} onOpenChange={setAbierto} base={base} onGuardado={lista.reload} reclamo={seleccion.item} puedeResponder={auth.can("reclamos.responder")} puedeFoto={auth.can("reclamos.crear")} /> : <NuevoReclamoDrawer key={seleccion.key} open={abierto} onOpenChange={setAbierto} base={base} onGuardado={lista.reload} conexionId={conexionId} conexionCodigo={codigo} reclamo={seleccion.item} />)}
  </div>
}
