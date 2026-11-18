import * as React from "react"
import { BellOffIcon, CalendarClockIcon, DropletIcon, PencilIcon, PlusIcon, RotateCcwIcon, SearchIcon, SearchXIcon, SquareCheckBigIcon, ZapOffIcon } from "lucide-react"
import { avisarError, avisarExito } from "@/lib/avisar"

import { useAuth } from "@/components/auth-provider"
import { Indicador, PiePaginacion } from "@/components/cobros/bloques"
import { EstadoModulo } from "@/components/modulo-estado"
import { EstadoVacio } from "@/components/estado-vacio"
import { BandaFiltros } from "@/components/tabla/banda-filtros"
import { InterrupcionDrawer } from "@/components/servicio/interrupcion-drawer"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useDebounced } from "@/hooks/use-debounced"
import { useAccionJunta, useModuloJunta } from "@/hooks/use-modulo"
import { useOpcionesCatalogo } from "@/hooks/use-opciones-catalogo"
import { api, jsonBody } from "@/lib/api"
import { interrupcionesRespuestaSchema, type Interrupcion } from "@/lib/modulos/contratos"
import { fechaHora, instanteAhora, situacionInterrupcion } from "@/lib/modulos/formato"

export default function ServicioInterrupcionesPage() {
  const auth = useAuth()
  const [ahora] = React.useState(() => Date.now())
  const [busqueda, setBusqueda] = React.useState("")
  const [estado, setEstado] = React.useState("todas")
  const [tipo, setTipo] = React.useState("todos")
  const [sector, setSector] = React.useState("todos")
  const [desde, setDesde] = React.useState("")
  const [hasta, setHasta] = React.useState("")
  const [porPagina, setPorPagina] = React.useState(8)
  const [pagina, setPagina] = React.useState(0)
  const [drawer, setDrawer] = React.useState<{ item: Interrupcion | null; clave: number } | null>(null)
  const [abierto, setAbierto] = React.useState(false)
  const [ocupada, setOcupada] = React.useState<number | null>(null)
  const texto = useDebounced(busqueda.trim(), 300)
  const ejecutar = useAccionJunta()

  const lista = useModuloJunta({
    permiso: "servicio.ver",
    sub: "/interrupciones",
    consulta: {
      q: texto || undefined, estado: estado === "todas" ? undefined : estado, programada: tipo === "todos" ? undefined : tipo === "programada",
      sectorId: sector === "todos" ? undefined : sector, desde: desde || undefined, hasta: hasta || undefined, limit: porPagina, offset: pagina * porPagina,
    },
    schema: interrupcionesRespuestaSchema,
  })
  const opciones = useOpcionesCatalogo()
  const datos = lista.data
  const puedeEditar = auth.can("servicio.editar")
  const fechasInvertidas = desde !== "" && hasta !== "" && desde > hasta
  const filtrosActivos = busqueda !== "" || estado !== "todas" || tipo !== "todos" || sector !== "todos" || desde !== "" || hasta !== ""
  const alElegir = (poner: (valor: string) => void) => (valor: string) => { poner(valor); setPagina(0) }
  const limpiar = () => { setBusqueda(""); setEstado("todas"); setTipo("todos"); setSector("todos"); setDesde(""); setHasta(""); setPagina(0) }
  const abrir = (item: Interrupcion | null) => { setDrawer((d) => ({ item, clave: (d?.clave ?? 0) + 1 })); setAbierto(true) }
  const situacion = (i: Interrupcion) => situacionInterrupcion(i.fechaInicio, i.fechaFin, ahora)

  async function finalizarAhora(i: Interrupcion) {
    if (ocupada !== null) return
    setOcupada(i.interrupcionId)
    try {
      const fin = instanteAhora()
      await ejecutar({
        real: (base) => api(`${base}/interrupciones/${i.interrupcionId}`, { method: "PATCH", body: jsonBody({ fechaFin: fin }) }),
      })
      avisarExito("Interrupción finalizada")
    } catch (razon) {
      avisarError("No se pudo finalizar la interrupción", razon)
    } finally {
      setOcupada(null)
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 lg:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Interrupciones</h1>
          <p className="max-w-3xl text-sm text-muted-foreground">Cortes del servicio por calle, programados o por fallas, y el aviso que se dio a los abonados.</p>
        </div>
        {puedeEditar && <Button onClick={() => abrir(null)}><PlusIcon /> Registrar interrupción</Button>}
      </div>

      <EstadoModulo origen={lista.origen} error={lista.error} nombre="las interrupciones" onReintentar={lista.reload}>
        {datos && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Indicador titulo="En curso" valor={String(datos.resumen.enCurso)} alerta={datos.resumen.enCurso > 0} detalle="Calles sin servicio ahora" icono={ZapOffIcon} />
              <Indicador titulo="Programadas" valor={String(datos.resumen.programadas)} detalle="Cortes por venir" icono={CalendarClockIcon} />
              <Indicador titulo="Sin avisar" valor={String(datos.resumen.sinNotificar)} alerta={datos.resumen.sinNotificar > 0} detalle="Abiertas sin aviso a los abonados" icono={BellOffIcon} />
            </div>

            {/* Banda de filtrado con rayado, igual que en Administración. */}
            <BandaFiltros etiqueta="Filtros de interrupciones">
              <InputGroup className="min-w-48 flex-1 bg-background sm:max-w-xs">
                <InputGroupAddon><SearchIcon aria-hidden="true" /></InputGroupAddon>
                <InputGroupInput aria-label="Buscar interrupción" placeholder="Buscar por motivo, calle o sector…" value={busqueda} onChange={(e) => { setBusqueda(e.target.value); setPagina(0) }} />
              </InputGroup>
              <label htmlFor="estado-interrupcion" className="text-xs text-muted-foreground">Estado</label>
              <Select value={estado} onValueChange={alElegir(setEstado)}>
                <SelectTrigger id="estado-interrupcion" className="w-36 bg-background"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="todas">Todas</SelectItem><SelectItem value="abierta">Abiertas</SelectItem><SelectItem value="cerrada">Finalizadas</SelectItem></SelectContent>
              </Select>
              <label htmlFor="tipo-interrupcion" className="text-xs text-muted-foreground">Tipo</label>
              <Select value={tipo} onValueChange={alElegir(setTipo)}>
                <SelectTrigger id="tipo-interrupcion" className="w-36 bg-background"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="todos">Todos</SelectItem><SelectItem value="programada">Programadas</SelectItem><SelectItem value="imprevista">Imprevistas</SelectItem></SelectContent>
              </Select>
              <label htmlFor="sector-interrupcion" className="text-xs text-muted-foreground">Sector</label>
              <Select value={sector} onValueChange={alElegir(setSector)}>
                <SelectTrigger id="sector-interrupcion" className="w-44 bg-background"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos los sectores</SelectItem>
                  {opciones.sectores.map((s) => <SelectItem key={s.id} value={String(s.id)}>{s.nombre}</SelectItem>)}
                </SelectContent>
              </Select>
              <label htmlFor="desde-interrupcion" className="text-xs text-muted-foreground">Desde</label>
              <Input id="desde-interrupcion" type="date" className="w-40 bg-background" value={desde} onChange={(e) => { setDesde(e.target.value); setPagina(0) }} />
              <label htmlFor="hasta-interrupcion" className="text-xs text-muted-foreground">Hasta</label>
              <Input id="hasta-interrupcion" type="date" className="w-40 bg-background" value={hasta} onChange={(e) => { setHasta(e.target.value); setPagina(0) }} aria-invalid={fechasInvertidas} />
              <Button variant="outline" className="bg-background" onClick={limpiar} disabled={!filtrosActivos}><RotateCcwIcon /> Limpiar</Button>
              {fechasInvertidas && <p role="alert" className="w-full text-sm text-destructive">La fecha «desde» no puede ser posterior a «hasta».</p>}
            </BandaFiltros>

            <div className="overflow-hidden rounded-xl border bg-card" aria-busy={lista.actualizando}>
              <div className="flex items-center gap-2 border-b px-4 py-3 text-sm font-medium">
                Interrupciones <span className="rounded-md bg-muted px-1.5 text-xs tabular-nums text-muted-foreground">{datos.total}</span>
              </div>
              <div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Inicio</TableHead><TableHead>Fin</TableHead><TableHead>Calle y sector</TableHead><TableHead>Motivo</TableHead>
                      <TableHead>Tipo</TableHead><TableHead>Aviso</TableHead><TableHead>Situación</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {/* El vacío va dentro de la tabla: la pantalla siempre muestra la tabla, también sin interrupciones. */}
                    {datos.items.length === 0 && (
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={8} className="p-0 whitespace-normal">
                          {filtrosActivos
                            ? <EstadoVacio icono={SearchXIcon} titulo="Ninguna interrupción coincide con los filtros." descripcion="Probá con otra búsqueda o quitá los filtros." accion={<Button variant="outline" onClick={limpiar}>Limpiar filtros</Button>} />
                            : <EstadoVacio icono={DropletIcon} titulo="Todavía no hay interrupciones registradas." descripcion="Los cortes del servicio que se registren aparecerán aquí." />}
                        </TableCell>
                      </TableRow>
                    )}
                    {datos.items.map((i) => {
                      const s = situacion(i)
                      return (
                        <TableRow key={i.interrupcionId}>
                          <TableCell className="tabular-nums">{fechaHora(i.fechaInicio)}</TableCell>
                          <TableCell className="tabular-nums">{i.fechaFin ? fechaHora(i.fechaFin) : "—"}</TableCell>
                          <TableCell><span className="font-medium">{i.calleNombre}</span><br /><span className="text-xs text-muted-foreground">{i.sectorNombre}</span></TableCell>
                          <TableCell className="max-w-64 truncate" title={i.motivo}>{i.motivo}</TableCell>
                          <TableCell><Badge variant="outline">{i.programada ? "Programada" : "Imprevista"}</Badge></TableCell>
                          <TableCell>{i.notificada ? <span>Sí{i.medioNotificacion ? ` · ${i.medioNotificacion}` : ""}</span> : <span className="text-muted-foreground">Sin avisar</span>}</TableCell>
                          <TableCell><Badge variant={s === "En curso" ? "destructive" : s === "Programada" ? "secondary" : "default"}>{s}</Badge></TableCell>
                          <TableCell className="text-right">
                            {puedeEditar && (
                              <div className="flex justify-end gap-1">
                                {s === "En curso" && (
                                  <Button variant="outline" size="sm" disabled={ocupada !== null} onClick={() => void finalizarAhora(i)}>
                                    <SquareCheckBigIcon /> Finalizar<span className="sr-only"> la interrupción {i.interrupcionId}</span>
                                  </Button>
                                )}
                                <Button variant="ghost" size="icon" className="size-8" onClick={() => abrir(i)}><PencilIcon /><span className="sr-only">Editar la interrupción {i.interrupcionId}</span></Button>
                              </div>
                            )}
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
              <PiePaginacion total={datos.total} pagina={pagina} porPagina={porPagina} nombre="interrupciones" onPagina={setPagina} onPorPagina={setPorPagina} />
            </div>
          </>
        )}
      </EstadoModulo>

      {drawer && <InterrupcionDrawer key={drawer.clave} open={abierto} onOpenChange={setAbierto} interrupcion={drawer.item} />}
    </div>
  )
}
