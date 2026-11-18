import * as React from "react"
import { CircleCheckBigIcon, ClockIcon, HandCoinsIcon, PencilIcon, PlusIcon, RotateCcwIcon, SearchIcon, SearchXIcon, WrenchIcon } from "lucide-react"

import { useAuth } from "@/components/auth-provider"
import { Indicador, PiePaginacion } from "@/components/cobros/bloques"
import { EstadoModulo } from "@/components/modulo-estado"
import { EstadoVacio } from "@/components/estado-vacio"
import { BandaFiltros } from "@/components/tabla/banda-filtros"
import { MantenimientoDrawer } from "@/components/servicio/mantenimiento-drawer"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useDebounced } from "@/hooks/use-debounced"
import { useModuloJunta } from "@/hooks/use-modulo"
import { useOpcionesCatalogo } from "@/hooks/use-opciones-catalogo"
import { mantenimientosRespuestaSchema, type Mantenimiento } from "@/lib/modulos/contratos"
import { ETIQUETA_ESTADO_MANTENIMIENTO, ETIQUETA_TIPO_MANTENIMIENTO, VARIANTE_ESTADO_MANTENIMIENTO } from "@/lib/modulos/etiquetas"
import { fechaCorta, lempiras } from "@/lib/modulos/formato"

export default function ServicioMantenimientosPage() {
  const auth = useAuth()
  const [busqueda, setBusqueda] = React.useState("")
  const [estado, setEstado] = React.useState("todos")
  const [tipo, setTipo] = React.useState("todos")
  const [sector, setSector] = React.useState("todos")
  const [desde, setDesde] = React.useState("")
  const [hasta, setHasta] = React.useState("")
  const [porPagina, setPorPagina] = React.useState(8)
  const [pagina, setPagina] = React.useState(0)
  const [drawer, setDrawer] = React.useState<{ item: Mantenimiento | null; clave: number } | null>(null)
  const [abierto, setAbierto] = React.useState(false)
  const texto = useDebounced(busqueda.trim(), 300)

  const lista = useModuloJunta({
    permiso: "servicio.ver",
    sub: "/mantenimientos",
    consulta: {
      q: texto || undefined, estado: estado === "todos" ? undefined : estado, tipo: tipo === "todos" ? undefined : tipo,
      sectorId: sector === "todos" ? undefined : sector, desde: desde || undefined, hasta: hasta || undefined, limit: porPagina, offset: pagina * porPagina,
    },
    schema: mantenimientosRespuestaSchema,
  })
  const opciones = useOpcionesCatalogo()
  const datos = lista.data
  const puedeEditar = auth.can("servicio.editar")
  const fechasInvertidas = desde !== "" && hasta !== "" && desde > hasta
  const filtrosActivos = busqueda !== "" || estado !== "todos" || tipo !== "todos" || sector !== "todos" || desde !== "" || hasta !== ""
  const alElegir = (poner: (valor: string) => void) => (valor: string) => { poner(valor); setPagina(0) }
  const limpiar = () => { setBusqueda(""); setEstado("todos"); setTipo("todos"); setSector("todos"); setDesde(""); setHasta(""); setPagina(0) }
  const abrir = (item: Mantenimiento | null) => { setDrawer((d) => ({ item, clave: (d?.clave ?? 0) + 1 })); setAbierto(true) }

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 lg:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Mantenimientos</h1>
          <p className="max-w-3xl text-sm text-muted-foreground">Trabajos preventivos y correctivos sobre la red, con su responsable, estado y costo.</p>
        </div>
        {puedeEditar && <Button onClick={() => abrir(null)}><PlusIcon /> Registrar mantenimiento</Button>}
      </div>

      <EstadoModulo origen={lista.origen} error={lista.error} nombre="los mantenimientos" onReintentar={lista.reload}>
        {datos && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Indicador titulo="Pendientes" valor={String(datos.resumen.pendientes)} alerta={datos.resumen.pendientes > 0} detalle="Reportados sin atender" icono={ClockIcon} />
              <Indicador titulo="En proceso" valor={String(datos.resumen.enProceso)} detalle="Con trabajo en marcha" icono={WrenchIcon} />
              <Indicador titulo="Resueltos" valor={String(datos.resumen.resueltos)} detalle="Trabajos terminados" icono={CircleCheckBigIcon} />
              <Indicador titulo="Costo total" valor={lempiras(datos.resumen.costoTotal)} detalle="Sin contar los cancelados" icono={HandCoinsIcon} />
            </div>

            {/* Banda de filtrado con rayado, igual que en Administración. */}
            <BandaFiltros etiqueta="Filtros de mantenimientos">
              <InputGroup className="min-w-48 flex-1 bg-background sm:max-w-xs">
                <InputGroupAddon><SearchIcon aria-hidden="true" /></InputGroupAddon>
                <InputGroupInput aria-label="Buscar mantenimiento" placeholder="Buscar por título, responsable o sector…" value={busqueda} onChange={(e) => { setBusqueda(e.target.value); setPagina(0) }} />
              </InputGroup>
              <label htmlFor="estado-mantenimiento" className="text-xs text-muted-foreground">Estado</label>
              <Select value={estado} onValueChange={alElegir(setEstado)}>
                <SelectTrigger id="estado-mantenimiento" className="w-36 bg-background"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
                  {Object.entries(ETIQUETA_ESTADO_MANTENIMIENTO).map(([valor, etiqueta]) => <SelectItem key={valor} value={valor}>{etiqueta}</SelectItem>)}
                </SelectContent>
              </Select>
              <label htmlFor="tipo-mantenimiento" className="text-xs text-muted-foreground">Tipo</label>
              <Select value={tipo} onValueChange={alElegir(setTipo)}>
                <SelectTrigger id="tipo-mantenimiento" className="w-36 bg-background"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
                  {Object.entries(ETIQUETA_TIPO_MANTENIMIENTO).map(([valor, etiqueta]) => <SelectItem key={valor} value={valor}>{etiqueta}</SelectItem>)}
                </SelectContent>
              </Select>
              <label htmlFor="sector-mantenimiento" className="text-xs text-muted-foreground">Sector</label>
              <Select value={sector} onValueChange={alElegir(setSector)}>
                <SelectTrigger id="sector-mantenimiento" className="w-44 bg-background"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos los sectores</SelectItem>
                  {opciones.sectores.map((s) => <SelectItem key={s.id} value={String(s.id)}>{s.nombre}</SelectItem>)}
                </SelectContent>
              </Select>
              <label htmlFor="desde-mantenimiento" className="text-xs text-muted-foreground">Reportado desde</label>
              <Input id="desde-mantenimiento" type="date" className="w-40 bg-background" value={desde} onChange={(e) => { setDesde(e.target.value); setPagina(0) }} />
              <label htmlFor="hasta-mantenimiento" className="text-xs text-muted-foreground">Hasta</label>
              <Input id="hasta-mantenimiento" type="date" className="w-40 bg-background" value={hasta} onChange={(e) => { setHasta(e.target.value); setPagina(0) }} aria-invalid={fechasInvertidas} />
              <Button variant="outline" className="bg-background" onClick={limpiar} disabled={!filtrosActivos}><RotateCcwIcon /> Limpiar</Button>
              {fechasInvertidas && <p role="alert" className="w-full text-sm text-destructive">La fecha «desde» no puede ser posterior a «hasta».</p>}
            </BandaFiltros>

            <div className="overflow-hidden rounded-xl border bg-card" aria-busy={lista.actualizando}>
              <div className="flex items-center gap-2 border-b px-4 py-3 text-sm font-medium">
                Mantenimientos <span className="rounded-md bg-muted px-1.5 text-xs tabular-nums text-muted-foreground">{datos.total}</span>
              </div>
              <div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Reporte</TableHead><TableHead>Trabajo</TableHead><TableHead>Sector</TableHead><TableHead>Tipo</TableHead><TableHead>Estado</TableHead>
                      <TableHead>Responsable</TableHead><TableHead className="text-right">Costo</TableHead><TableHead>Resolución</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {/* El vacío va dentro de la tabla: la pantalla siempre muestra la tabla, también sin mantenimientos. */}
                    {datos.items.length === 0 && (
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={9} className="p-0 whitespace-normal">
                          {filtrosActivos
                            ? <EstadoVacio icono={SearchXIcon} titulo="Ningún mantenimiento coincide con los filtros." descripcion="Probá con otra búsqueda o quitá los filtros." accion={<Button variant="outline" onClick={limpiar}>Limpiar filtros</Button>} />
                            : <EstadoVacio icono={WrenchIcon} titulo="Todavía no hay mantenimientos registrados." descripcion="Los trabajos preventivos y correctivos que se registren aparecerán aquí." />}
                        </TableCell>
                      </TableRow>
                    )}
                    {datos.items.map((m) => (
                      <TableRow key={m.mantenimientoId} className={m.estado === "cancelado" ? "text-muted-foreground" : ""}>
                        <TableCell className="tabular-nums">{fechaCorta(m.fechaReporte)}</TableCell>
                        <TableCell className="max-w-64 truncate font-medium" title={m.titulo}>{m.titulo}{m.tieneFoto && <Badge variant="outline" className="ml-2">Con foto</Badge>}</TableCell>
                        <TableCell>{m.sectorNombre ?? "Toda la red"}</TableCell>
                        <TableCell><Badge variant="outline">{ETIQUETA_TIPO_MANTENIMIENTO[m.tipo]}</Badge></TableCell>
                        <TableCell><Badge variant={VARIANTE_ESTADO_MANTENIMIENTO[m.estado]}>{ETIQUETA_ESTADO_MANTENIMIENTO[m.estado]}</Badge></TableCell>
                        <TableCell>{m.responsable ?? "—"}</TableCell>
                        <TableCell className="text-right tabular-nums">{lempiras(m.costo)}</TableCell>
                        <TableCell className="tabular-nums">{m.fechaResolucion ? fechaCorta(m.fechaResolucion) : "—"}</TableCell>
                        <TableCell className="text-right">
                          {puedeEditar && <Button variant="ghost" size="icon" className="size-8" onClick={() => abrir(m)}><PencilIcon /><span className="sr-only">Editar el mantenimiento {m.titulo}</span></Button>}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <PiePaginacion total={datos.total} pagina={pagina} porPagina={porPagina} nombre="mantenimientos" onPagina={setPagina} onPorPagina={setPorPagina} />
            </div>
          </>
        )}
      </EstadoModulo>

      {drawer && <MantenimientoDrawer key={drawer.clave} open={abierto} onOpenChange={setAbierto} mantenimiento={drawer.item} />}
    </div>
  )
}
