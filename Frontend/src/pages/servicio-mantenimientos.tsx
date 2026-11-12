import * as React from "react"
import { CircleCheckBigIcon, ClockIcon, HandCoinsIcon, PencilIcon, PlusIcon, RotateCcwIcon, WrenchIcon } from "lucide-react"

import { useAuth } from "@/components/auth-provider"
import { Buscador, Indicador, PiePaginacion } from "@/components/cobros/bloques"
import { DemoBadge } from "@/components/demo-badge"
import { EstadoModulo } from "@/components/modulo-estado"
import { MantenimientoDrawer } from "@/components/servicio/mantenimiento-drawer"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useDebounced } from "@/hooks/use-debounced"
import { useModuloJunta } from "@/hooks/use-modulo"
import { useOpcionesCatalogo } from "@/hooks/use-opciones-catalogo"
import { fuenteMantenimientos } from "@/lib/demo/fuentes"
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
    fuente: fuenteMantenimientos,
  })
  const opciones = useOpcionesCatalogo(lista.esDemo)
  const datos = lista.data
  const puedeEditar = auth.can("servicio.editar")
  const fechasInvertidas = desde !== "" && hasta !== "" && desde > hasta
  const filtrosActivos = busqueda !== "" || estado !== "todos" || tipo !== "todos" || sector !== "todos" || desde !== "" || hasta !== ""
  const alElegir = (poner: (valor: string) => void) => (valor: string) => { poner(valor); setPagina(0) }
  const limpiar = () => { setBusqueda(""); setEstado("todos"); setTipo("todos"); setSector("todos"); setDesde(""); setHasta(""); setPagina(0) }
  const abrir = (item: Mantenimiento | null) => { setDrawer((d) => ({ item, clave: (d?.clave ?? 0) + 1 })); setAbierto(true) }

  return (
    <div className="flex flex-col gap-4 px-4 lg:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="max-w-3xl text-muted-foreground">Trabajos preventivos y correctivos sobre la red, con su responsable, estado y costo.</p>
        <div className="flex flex-wrap items-center gap-2">
          {lista.esDemo && <DemoBadge />}
          {puedeEditar && <Button onClick={() => abrir(null)}><PlusIcon /> Registrar mantenimiento</Button>}
        </div>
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

            <div className="flex flex-col gap-3" role="search" aria-label="Filtros de mantenimientos">
              <div className="flex flex-wrap items-center gap-2">
                <Buscador etiqueta="Buscar mantenimiento" placeholder="Buscar por título, responsable o sector…" valor={busqueda} onCambio={(v) => { setBusqueda(v); setPagina(0) }} />
                <Select value={estado} onValueChange={alElegir(setEstado)}>
                  <SelectTrigger aria-label="Estado"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Estado: todos</SelectItem>
                    {Object.entries(ETIQUETA_ESTADO_MANTENIMIENTO).map(([valor, etiqueta]) => <SelectItem key={valor} value={valor}>{etiqueta}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={tipo} onValueChange={alElegir(setTipo)}>
                  <SelectTrigger aria-label="Tipo"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Tipo: todos</SelectItem>
                    {Object.entries(ETIQUETA_TIPO_MANTENIMIENTO).map(([valor, etiqueta]) => <SelectItem key={valor} value={valor}>{etiqueta}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={sector} onValueChange={alElegir(setSector)}>
                  <SelectTrigger aria-label="Sector"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos los sectores</SelectItem>
                    {opciones.sectores.map((s) => <SelectItem key={s.id} value={String(s.id)}>{s.nombre}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-wrap items-end gap-3">
                <Field className="w-44"><FieldLabel htmlFor="desde-mantenimiento">Reportado desde</FieldLabel><Input id="desde-mantenimiento" type="date" value={desde} onChange={(e) => { setDesde(e.target.value); setPagina(0) }} /></Field>
                <Field className="w-44"><FieldLabel htmlFor="hasta-mantenimiento">Hasta</FieldLabel><Input id="hasta-mantenimiento" type="date" value={hasta} onChange={(e) => { setHasta(e.target.value); setPagina(0) }} aria-invalid={fechasInvertidas} /></Field>
                <Button variant="outline" onClick={limpiar} disabled={!filtrosActivos}><RotateCcwIcon /> Limpiar</Button>
                {fechasInvertidas && <p role="alert" className="text-sm text-destructive">La fecha «desde» no puede ser posterior a «hasta».</p>}
              </div>
            </div>

            <Card className="py-0">
              <div aria-busy={lista.actualizando}>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Reporte</TableHead><TableHead>Trabajo</TableHead><TableHead>Sector</TableHead><TableHead>Tipo</TableHead><TableHead>Estado</TableHead>
                      <TableHead>Responsable</TableHead><TableHead className="text-right">Costo</TableHead><TableHead>Resolución</TableHead>
                      <TableHead className="text-right"><span className="sr-only">Acciones</span></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {datos.items.length === 0 && (
                      <TableRow><TableCell colSpan={9} className="py-8 text-center text-muted-foreground">
                        {filtrosActivos ? "Ningún mantenimiento coincide con los filtros." : "Todavía no hay mantenimientos registrados."}
                      </TableCell></TableRow>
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
            </Card>
          </>
        )}
      </EstadoModulo>

      {drawer && <MantenimientoDrawer key={drawer.clave} open={abierto} onOpenChange={setAbierto} mantenimiento={drawer.item} esDemo={lista.esDemo} />}
    </div>
  )
}
