import * as React from "react"
import { ClockAlertIcon, HandCoinsIcon, PauseCircleIcon, PlugZapIcon, RotateCcwIcon, UsersIcon } from "lucide-react"

import { Buscador, Indicador, PiePaginacion } from "@/components/cobros/bloques"
import { ReconectarDrawer, SuspenderDrawer } from "@/components/cobros/suspension-drawers"
import { useAuth } from "@/components/auth-provider"
import { DemoBadge } from "@/components/demo-badge"
import { EstadoModulo } from "@/components/modulo-estado"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useModuloJunta } from "@/hooks/use-modulo"
import { fuenteMorosos, fuenteSuspensiones } from "@/lib/demo/fuentes"
import { morososRespuestaSchema, suspensionesRespuestaSchema, type Moroso } from "@/lib/modulos/contratos"
import { centavosATexto, fechaCorta, lempiras, periodoCorto, sumarDinero } from "@/lib/modulos/formato"

type Pedido =
  | { tipo: "suspender"; moroso: Moroso }
  | { tipo: "reconectar"; conexionId: number; codigo: string; nombre: string }
type Accion = Pedido & { clave: number }

export default function CobrosMorososPage() {
  const auth = useAuth()
  const morosos = useModuloJunta({
    permiso: "cobros.ver", sub: "/morosos", consulta: { limit: 500 }, schema: morososRespuestaSchema, fuente: fuenteMorosos,
  })
  const suspensiones = useModuloJunta({
    permiso: "cobros.ver", sub: "/suspensiones", consulta: { limit: 100 }, schema: suspensionesRespuestaSchema, fuente: fuenteSuspensiones,
  })
  const [busqueda, setBusqueda] = React.useState("")
  const [sector, setSector] = React.useState("todos")
  const [meses, setMeses] = React.useState("todos")
  const [soloCandidatas, setSoloCandidatas] = React.useState(false)
  const [porPagina, setPorPagina] = React.useState(8)
  const [pagina, setPagina] = React.useState(0)
  const [accion, setAccion] = React.useState<Accion | null>(null)
  const [abierta, setAbierta] = React.useState(false)
  const puedeSuspender = auth.can("cobros.suspender")

  const items = React.useMemo(() => morosos.data?.items ?? [], [morosos.data])
  const sectores = React.useMemo(() => [...new Set(items.map((m) => m.sector))].sort(), [items])
  const filtrados = React.useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    return items
      .filter((m) => !q || `${m.codigo} ${m.nombreCompleto}`.toLowerCase().includes(q))
      .filter((m) => sector === "todos" || m.sector === sector)
      .filter((m) => meses === "todos" || m.mesesAdeudados >= Number(meses))
      .filter((m) => !soloCandidatas || m.candidataSuspension)
  }, [items, busqueda, sector, meses, soloCandidatas])
  const visibles = filtrados.slice(pagina * porPagina, (pagina + 1) * porPagina)
  const filtrosActivos = busqueda !== "" || sector !== "todos" || meses !== "todos" || soloCandidatas
  const limpiar = () => { setBusqueda(""); setSector("todos"); setMeses("todos"); setSoloCandidatas(false); setPagina(0) }
  const abrir = (siguiente: Pedido) => { setAccion((a) => ({ ...siguiente, clave: (a?.clave ?? 0) + 1 })); setAbierta(true) }
  const esDemo = morosos.esDemo || suspensiones.esDemo

  return (
    <div className="flex flex-col gap-4 px-4 lg:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="max-w-3xl text-muted-foreground">
          Control de la mora acumulada y de las suspensiones del servicio según el límite de meses adeudados de la junta.
        </p>
        {esDemo && <DemoBadge />}
      </div>

      <Tabs defaultValue="morosos" className="gap-4">
        <TabsList>
          <TabsTrigger value="morosos">Conexiones morosas</TabsTrigger>
          <TabsTrigger value="suspensiones">Suspensiones</TabsTrigger>
        </TabsList>

        <TabsContent value="morosos" className="flex flex-col gap-4">
          <EstadoModulo origen={morosos.origen} error={morosos.error} nombre="el reporte de morosos" onReintentar={morosos.reload}>
            {morosos.data && (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <Indicador titulo="Conexiones morosas" valor={String(morosos.data.resumen.conexiones)} detalle="Con deuda vencida" icono={UsersIcon} />
                  <Indicador titulo="Deuda vencida total" valor={lempiras(morosos.data.resumen.deudaTotal)} detalle="Mensualidades y otros rubros" icono={HandCoinsIcon} />
                  <Indicador
                    titulo="Candidatas a suspensión" valor={String(morosos.data.resumen.candidatas)} alerta={morosos.data.resumen.candidatas > 0}
                    detalle={`Alcanzan el umbral de ${items[0]?.umbralMeses ?? "—"} meses`} icono={PauseCircleIcon}
                  />
                  <Indicador
                    titulo="En mensualidades" valor={lempiras(centavosATexto(sumarDinero(items.map((m) => m.deudaMensualidades))))}
                    detalle={`Otros rubros: ${lempiras(centavosATexto(sumarDinero(items.map((m) => m.deudaOtros))))}`} icono={ClockAlertIcon}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2" role="search" aria-label="Filtros de morosos">
                  <Buscador etiqueta="Buscar moroso" placeholder="Buscar por código o abonado…" valor={busqueda} onCambio={(v) => { setBusqueda(v); setPagina(0) }} />
                  <Select value={sector} onValueChange={(v) => { setSector(v); setPagina(0) }}>
                    <SelectTrigger aria-label="Sector"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todos">Todos los sectores</SelectItem>
                      {sectores.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Select value={meses} onValueChange={(v) => { setMeses(v); setPagina(0) }}>
                    <SelectTrigger aria-label="Meses adeudados"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todos">Cualquier mora</SelectItem>
                      {["1", "2", "3", "4"].map((n) => <SelectItem key={n} value={n}>{n} o más meses</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <div className="flex items-center gap-2">
                    <Checkbox id="solo-candidatas" checked={soloCandidatas} onCheckedChange={(v) => { setSoloCandidatas(v === true); setPagina(0) }} />
                    <Label htmlFor="solo-candidatas">Solo candidatas</Label>
                  </div>
                  <Button variant="outline" onClick={limpiar} disabled={!filtrosActivos}><RotateCcwIcon /> Limpiar</Button>
                </div>

                <Card className="py-0">
                  <div aria-busy={morosos.actualizando}>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Conexión</TableHead><TableHead>Abonado</TableHead><TableHead>Ubicación</TableHead><TableHead>Meses</TableHead>
                          <TableHead className="text-right">Mensualidades</TableHead><TableHead className="text-right">Otros</TableHead>
                          <TableHead className="text-right">Deuda total</TableHead><TableHead>Período</TableHead><TableHead>Situación</TableHead>
                          <TableHead className="text-right"><span className="sr-only">Acciones</span></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {visibles.length === 0 && (
                          <TableRow><TableCell colSpan={10} className="py-8 text-center text-muted-foreground">
                            {items.length === 0 ? "No hay conexiones con deuda vencida." : "Ninguna conexión coincide con los filtros."}
                          </TableCell></TableRow>
                        )}
                        {visibles.map((m) => (
                          <TableRow key={m.conexionId}>
                            <TableCell className="font-mono text-sm">{m.codigo}</TableCell>
                            <TableCell><span className="font-medium">{m.nombreCompleto}</span><br /><span className="font-mono text-xs text-muted-foreground">{m.dni}</span></TableCell>
                            <TableCell>{m.sector}{m.calle ? ` · ${m.calle}` : m.bloque ? ` · Bloque ${m.bloque}` : ""}{m.numeroCasa ? `, casa ${m.numeroCasa}` : ""}</TableCell>
                            <TableCell><Badge variant={m.mesesAdeudados >= m.umbralMeses ? "destructive" : "secondary"}>{m.mesesAdeudados} {m.mesesAdeudados === 1 ? "mes" : "meses"}</Badge></TableCell>
                            <TableCell className="text-right tabular-nums">{lempiras(m.deudaMensualidades)}</TableCell>
                            <TableCell className="text-right tabular-nums">{lempiras(m.deudaOtros)}</TableCell>
                            <TableCell className="text-right font-medium tabular-nums">{lempiras(m.deudaTotal)}</TableCell>
                            <TableCell>{m.desdePeriodo ? `${periodoCorto(m.desdePeriodo)}${m.hastaPeriodo && m.hastaPeriodo !== m.desdePeriodo ? ` – ${periodoCorto(m.hastaPeriodo)}` : ""}` : "—"}</TableCell>
                            <TableCell>
                              {m.estadoConexion === "suspendida" ? <Badge variant="outline">Suspendida</Badge>
                                : m.candidataSuspension ? <Badge variant="destructive">Candidata a suspensión</Badge>
                                : <Badge variant="secondary">En seguimiento</Badge>}
                            </TableCell>
                            <TableCell className="text-right">
                              {puedeSuspender && m.estadoConexion === "activa" && (
                                <Button variant={m.candidataSuspension ? "destructive" : "outline"} size="sm" onClick={() => abrir({ tipo: "suspender", moroso: m })}>
                                  <PauseCircleIcon /> Suspender<span className="sr-only"> la conexión {m.codigo}</span>
                                </Button>
                              )}
                              {puedeSuspender && m.estadoConexion === "suspendida" && (
                                <Button variant="outline" size="sm" onClick={() => abrir({ tipo: "reconectar", conexionId: m.conexionId, codigo: m.codigo, nombre: m.nombreCompleto })}>
                                  <PlugZapIcon /> Reconectar<span className="sr-only"> la conexión {m.codigo}</span>
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                  <PiePaginacion total={filtrados.length} pagina={pagina} porPagina={porPagina} nombre="conexiones" onPagina={setPagina} onPorPagina={setPorPagina} />
                </Card>
              </>
            )}
          </EstadoModulo>
        </TabsContent>

        <TabsContent value="suspensiones" className="flex flex-col gap-4">
          <EstadoModulo origen={suspensiones.origen} error={suspensiones.error} nombre="las suspensiones" onReintentar={suspensiones.reload}>
            {suspensiones.data && (
              <Card className="py-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Conexión</TableHead><TableHead>Suspendida el</TableHead><TableHead>Motivo</TableHead><TableHead>Meses</TableHead>
                      <TableHead>Estado</TableHead><TableHead className="text-right"><span className="sr-only">Acciones</span></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {suspensiones.data.items.length === 0 && <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">Todavía no hay suspensiones registradas.</TableCell></TableRow>}
                    {suspensiones.data.items.map((s) => (
                      <TableRow key={s.suspensionId}>
                        <TableCell className="font-mono text-sm">{s.conexionCodigo}</TableCell>
                        <TableCell>{fechaCorta(s.fechaSuspension)}</TableCell>
                        <TableCell>{s.motivo}</TableCell>
                        <TableCell className="tabular-nums">{s.mesesAdeudados ?? "—"}</TableCell>
                        <TableCell>{s.fechaReconexion ? <Badge variant="outline">Reconectada el {fechaCorta(s.fechaReconexion)}</Badge> : <Badge variant="destructive">Suspendida</Badge>}</TableCell>
                        <TableCell className="text-right">
                          {puedeSuspender && !s.fechaReconexion && (
                            <Button variant="outline" size="sm" onClick={() => abrir({ tipo: "reconectar", conexionId: s.conexionId, codigo: s.conexionCodigo, nombre: `Suspendida desde el ${fechaCorta(s.fechaSuspension)}` })}>
                              <PlugZapIcon /> Reconectar<span className="sr-only"> la conexión {s.conexionCodigo}</span>
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            )}
          </EstadoModulo>
        </TabsContent>
      </Tabs>

      {accion?.tipo === "suspender" && <SuspenderDrawer key={accion.clave} open={abierta} onOpenChange={setAbierta} moroso={accion.moroso} esDemo={esDemo} />}
      {accion?.tipo === "reconectar" && (
        <ReconectarDrawer key={accion.clave} open={abierta} onOpenChange={setAbierta} esDemo={esDemo} conexion={{ conexionId: accion.conexionId, codigo: accion.codigo, nombre: accion.nombre }} />
      )}
    </div>
  )
}
