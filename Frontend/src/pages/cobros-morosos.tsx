import * as React from "react"
import { ClockAlertIcon, HandCoinsIcon, HistoryIcon, PauseCircleIcon, PlugZapIcon, RotateCcwIcon, SearchIcon, SearchXIcon, SmileIcon, UsersIcon } from "lucide-react"

import { Indicador, PiePaginacion } from "@/components/cobros/bloques"
import { ReconectarDrawer, SuspenderDrawer } from "@/components/cobros/suspension-drawers"
import { useAuth } from "@/components/auth-provider"
import { EstadoModulo } from "@/components/modulo-estado"
import { EstadoVacio } from "@/components/estado-vacio"
import { BandaFiltros } from "@/components/tabla/banda-filtros"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useModuloJunta } from "@/hooks/use-modulo"
import { useDebounced } from "@/hooks/use-debounced"
import { useOpcionesCatalogo } from "@/hooks/use-opciones-catalogo"
import { morososRespuestaSchema, suspensionesRespuestaSchema, type Moroso } from "@/lib/modulos/contratos"
import { centavosATexto, fechaCorta, lempiras, periodoCorto, sumarDinero } from "@/lib/modulos/formato"

type Pedido =
  | { tipo: "suspender"; moroso: Moroso }
  | { tipo: "reconectar"; conexionId: number; codigo: string; nombre: string }
type Accion = Pedido & { clave: number }

export default function CobrosMorososPage() {
  const auth = useAuth()
  const [busqueda, setBusqueda] = React.useState("")
  const [sector, setSector] = React.useState("todos")
  const [soloCandidatas, setSoloCandidatas] = React.useState(false)
  const [porPagina, setPorPagina] = React.useState(8)
  const [pagina, setPagina] = React.useState(0)
  const [paginaSuspensiones, setPaginaSuspensiones] = React.useState(0)
  const [porPaginaSuspensiones, setPorPaginaSuspensiones] = React.useState(8)
  const [accion, setAccion] = React.useState<Accion | null>(null)
  const [abierta, setAbierta] = React.useState(false)
  const puedeSuspender = auth.can("cobros.suspender")
  const opciones = useOpcionesCatalogo()
  const texto = useDebounced(busqueda.trim(), 300)
  const morosos = useModuloJunta({
    permiso: "cobros.ver", sub: "/morosos", schema: morososRespuestaSchema,
    consulta: { q: texto || undefined, sectorId: sector === "todos" ? undefined : sector, candidataSuspension: soloCandidatas || undefined, limit: porPagina, offset: pagina * porPagina },
  })
  const suspensiones = useModuloJunta({
    permiso: "cobros.ver", sub: "/suspensiones", schema: suspensionesRespuestaSchema,
    consulta: { limit: porPaginaSuspensiones, offset: paginaSuspensiones * porPaginaSuspensiones },
  })

  const items = React.useMemo(() => morosos.data?.items ?? [], [morosos.data])
  const visibles = items
  const filtrosActivos = busqueda !== "" || sector !== "todos" || soloCandidatas
  const limpiar = () => { setBusqueda(""); setSector("todos"); setSoloCandidatas(false); setPagina(0) }
  const abrir = (siguiente: Pedido) => { setAccion((a) => ({ ...siguiente, clave: (a?.clave ?? 0) + 1 })); setAbierta(true) }

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 lg:px-6">
      <div className="space-y-1 pt-1">
        <h1 className="text-2xl font-semibold tracking-tight">Morosos y suspensiones</h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          Control de la mora acumulada y de las suspensiones del servicio según el límite de meses adeudados de la junta.
        </p>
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
                    titulo="Mensualidades en esta página" valor={lempiras(centavosATexto(sumarDinero(items.map((m) => m.deudaMensualidades))))}
                    detalle={`Otros rubros en esta página: ${lempiras(centavosATexto(sumarDinero(items.map((m) => m.deudaOtros))))}`} icono={ClockAlertIcon}
                 />
                </div>

                {/* Banda de filtrado con rayado, igual que en Administración. */}
                <BandaFiltros etiqueta="Filtros de morosos">
                  <InputGroup className="min-w-48 flex-1 bg-background sm:max-w-xs">
                    <InputGroupAddon><SearchIcon aria-hidden="true" /></InputGroupAddon>
                    <InputGroupInput aria-label="Buscar moroso" placeholder="Buscar por código o abonado…" value={busqueda} onChange={(e) => { setBusqueda(e.target.value); setPagina(0) }} />
                  </InputGroup>
                  <label htmlFor="sector-morosos" className="text-xs text-muted-foreground">Sector</label>
                  <Select value={sector} onValueChange={(v) => { setSector(v); setPagina(0) }}>
                    <SelectTrigger id="sector-morosos" className="w-44 bg-background"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todos">Todos los sectores</SelectItem>
                      {opciones.sectores.map((s) => <SelectItem key={s.id} value={String(s.id)}>{s.nombre}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <label htmlFor="meses-morosos" className="text-xs text-muted-foreground">Meses adeudados</label>
                  <Select value="todos" disabled>
                    <SelectTrigger id="meses-morosos" className="w-40 bg-background" title="El servidor todavía no permite filtrar por meses adeudados"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todos">Cualquier mora</SelectItem>
                    </SelectContent>
                  </Select>
                  <div className="flex items-center gap-2">
                    <Checkbox id="solo-candidatas" checked={soloCandidatas} onCheckedChange={(v) => { setSoloCandidatas(v === true); setPagina(0) }} />
                    <Label htmlFor="solo-candidatas">Solo candidatas</Label>
                  </div>
                  <Button variant="outline" className="bg-background" onClick={limpiar} disabled={!filtrosActivos}><RotateCcwIcon /> Limpiar</Button>
                </BandaFiltros>

                <div className="overflow-hidden rounded-xl border bg-card" aria-busy={morosos.actualizando}>
                  <div className="flex items-center gap-2 border-b px-4 py-3 text-sm font-medium">
                    Conexiones morosas <span className="rounded-md bg-muted px-1.5 text-xs tabular-nums text-muted-foreground">{morosos.data.total}</span>
                  </div>
                  <div>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Conexión</TableHead><TableHead>Abonado</TableHead><TableHead>Ubicación</TableHead><TableHead>Meses</TableHead>
                          <TableHead className="text-right">Mensualidades</TableHead><TableHead className="text-right">Otros</TableHead>
                          <TableHead className="text-right">Deuda total</TableHead><TableHead>Período</TableHead><TableHead>Situación</TableHead>
                          <TableHead className="text-right">Acciones</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {/* El vacío va dentro de la tabla: la pantalla siempre muestra la tabla, también sin morosos. */}
                        {visibles.length === 0 && (
                          <TableRow className="hover:bg-transparent">
                            <TableCell colSpan={10} className="p-0 whitespace-normal">
                              {filtrosActivos
                                ? <EstadoVacio icono={SearchXIcon} titulo="Ninguna conexión coincide con los filtros." descripcion="Probá con otra búsqueda o quitá los filtros." accion={<Button variant="outline" onClick={limpiar}>Limpiar filtros</Button>} />
                                : <EstadoVacio icono={SmileIcon} titulo="No hay conexiones con deuda vencida." descripcion="Cuando una conexión acumule mensualidades vencidas aparecerá aquí." />}
                            </TableCell>
                          </TableRow>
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
                  <PiePaginacion total={morosos.data.total} pagina={pagina} porPagina={porPagina} nombre="conexiones" onPagina={setPagina} onPorPagina={setPorPagina} />
                </div>
              </>
            )}
          </EstadoModulo>
        </TabsContent>

        <TabsContent value="suspensiones" className="flex flex-col gap-4">
          <EstadoModulo origen={suspensiones.origen} error={suspensiones.error} nombre="las suspensiones" onReintentar={suspensiones.reload}>
            {suspensiones.data && (
              <div className="overflow-hidden rounded-xl border bg-card">
                <div className="flex items-center gap-2 border-b px-4 py-3 text-sm font-medium">
                  Suspensiones <span className="rounded-md bg-muted px-1.5 text-xs tabular-nums text-muted-foreground">{suspensiones.data.total}</span>
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Conexión</TableHead><TableHead>Suspendida el</TableHead><TableHead>Motivo</TableHead><TableHead>Meses</TableHead>
                      <TableHead>Estado</TableHead><TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {suspensiones.data.items.length === 0 && (
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={6} className="p-0 whitespace-normal">
                          <EstadoVacio icono={HistoryIcon} titulo="Todavía no hay suspensiones registradas." descripcion="Las suspensiones y reconexiones de la junta quedarán en este historial." />
                        </TableCell>
                      </TableRow>
                    )}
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
                <PiePaginacion total={suspensiones.data.total} pagina={paginaSuspensiones} porPagina={porPaginaSuspensiones} nombre="suspensiones" onPagina={setPaginaSuspensiones} onPorPagina={setPorPaginaSuspensiones} />
              </div>
            )}
          </EstadoModulo>
        </TabsContent>
      </Tabs>

      {accion?.tipo === "suspender" && <SuspenderDrawer key={accion.clave} open={abierta} onOpenChange={setAbierta} moroso={accion.moroso} />}
      {accion?.tipo === "reconectar" && (
        <ReconectarDrawer key={accion.clave} open={abierta} onOpenChange={setAbierta}  conexion={{ conexionId: accion.conexionId, codigo: accion.codigo, nombre: accion.nombre }} />
      )}
    </div>
  )
}
