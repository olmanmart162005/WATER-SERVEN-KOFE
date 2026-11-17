import * as React from "react"
import { BanknoteIcon, BanIcon, ClockAlertIcon, EyeIcon, HandCoinsIcon, ReceiptTextIcon, RotateCcwIcon, SearchIcon, SearchXIcon } from "lucide-react"

import { Indicador, PiePaginacion } from "@/components/cobros/bloques"
import { CargoDrawer } from "@/components/cobros/cargo-drawer"
import { EstadoModulo } from "@/components/modulo-estado"
import { EstadoVacio } from "@/components/estado-vacio"
import { BandaFiltros } from "@/components/tabla/banda-filtros"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useDebounced } from "@/hooks/use-debounced"
import { useModuloJunta } from "@/hooks/use-modulo"
import { cargosRespuestaSchema } from "@/lib/modulos/contratos"
import { ETIQUETA_ESTADO_CARGO, ETIQUETA_TIPO_CARGO, VARIANTE_ESTADO_CARGO } from "@/lib/modulos/etiquetas"
import { fechaCorta, lempiras, periodoCorto, ultimosPeriodos } from "@/lib/modulos/formato"
import { hoyLocal } from "@/lib/operaciones-api"

export default function CobrosCargosPage() {
  const [hoy] = React.useState(hoyLocal)
  const periodos = React.useMemo(() => ultimosPeriodos(hoy, 12), [hoy])
  const [busqueda, setBusqueda] = React.useState("")
  const [tipo, setTipo] = React.useState("todos")
  const [estado, setEstado] = React.useState("todos")
  const [periodo, setPeriodo] = React.useState("todos")
  const [porPagina, setPorPagina] = React.useState(8)
  const [pagina, setPagina] = React.useState(0)
  const [seleccion, setSeleccion] = React.useState<{ id: number; clave: number } | null>(null)
  const [abierto, setAbierto] = React.useState(false)
  const texto = useDebounced(busqueda.trim(), 300)

  const cargos = useModuloJunta({
    permiso: "cobros.ver",
    sub: "/cargos",
    consulta: {
      q: texto || undefined,
      tipo: tipo === "todos" ? undefined : tipo,
      estado: estado === "todos" ? undefined : estado,
      periodo: periodo === "todos" ? undefined : periodo,
      limit: porPagina,
      offset: pagina * porPagina,
    },
    schema: cargosRespuestaSchema,
  })
  const datos = cargos.data
  const filtrosActivos = busqueda !== "" || tipo !== "todos" || estado !== "todos" || periodo !== "todos"
  const alElegir = (poner: (valor: string) => void) => (valor: string) => { poner(valor); setPagina(0) }
  const limpiar = () => { setBusqueda(""); setTipo("todos"); setEstado("todos"); setPeriodo("todos"); setPagina(0) }
  const abrir = (id: number) => { setSeleccion((s) => ({ id, clave: (s?.clave ?? 0) + 1 })); setAbierto(true) }

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 lg:px-6">
      <div className="space-y-1 pt-1">
        <h1 className="text-2xl font-semibold tracking-tight">Cargos</h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          Registro y control de los rubros exigibles a los abonados: mensualidades, pegues, reconexiones y multas.
        </p>
      </div>

      <EstadoModulo origen={cargos.origen} error={cargos.error} nombre="los cargos" onReintentar={cargos.reload}>
        {datos && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Indicador titulo="Pendiente de cobro" valor={lempiras(datos.resumen.pendiente)} detalle="Saldo de los cargos vigentes" icono={HandCoinsIcon} />
              <Indicador titulo="Cobrado" valor={lempiras(datos.resumen.cobrado)} detalle="Aplicado en pagos registrados" icono={BanknoteIcon} />
              <Indicador
                titulo="Vencidos en mora" valor={lempiras(datos.resumen.vencidos.monto)} alerta={datos.resumen.vencidos.cantidad > 0}
                detalle={`${datos.resumen.vencidos.cantidad} cargos con saldo vencido`} icono={ClockAlertIcon}
              />
              <Indicador titulo="Anulados" valor={lempiras(datos.resumen.anulados.monto)} detalle={`${datos.resumen.anulados.cantidad} cargos anulados`} icono={BanIcon} />
            </div>

            {/* Banda de filtrado con rayado, igual que en Administración. */}
            <BandaFiltros etiqueta="Filtros de cargos">
              <InputGroup className="min-w-48 flex-1 bg-background sm:max-w-xs">
                <InputGroupAddon><SearchIcon aria-hidden="true" /></InputGroupAddon>
                <InputGroupInput aria-label="Buscar cargo" placeholder="Buscar por conexión, abonado o descripción…" value={busqueda} onChange={(e) => { setBusqueda(e.target.value); setPagina(0) }} />
              </InputGroup>
              <label htmlFor="tipo-cargos" className="text-xs text-muted-foreground">Tipo</label>
              <Select value={tipo} onValueChange={alElegir(setTipo)}>
                <SelectTrigger id="tipo-cargos" className="w-40 bg-background"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos los tipos</SelectItem>
                  {Object.entries(ETIQUETA_TIPO_CARGO).map(([valor, etiqueta]) => <SelectItem key={valor} value={valor}>{etiqueta}</SelectItem>)}
                </SelectContent>
              </Select>
              <label htmlFor="estado-cargos" className="text-xs text-muted-foreground">Estado</label>
              <Select value={estado} onValueChange={alElegir(setEstado)}>
                <SelectTrigger id="estado-cargos" className="w-40 bg-background"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
                  {Object.entries(ETIQUETA_ESTADO_CARGO).map(([valor, etiqueta]) => <SelectItem key={valor} value={valor}>{etiqueta}</SelectItem>)}
                </SelectContent>
              </Select>
              <label htmlFor="periodo-cargos" className="text-xs text-muted-foreground">Período</label>
              <Select value={periodo} onValueChange={alElegir(setPeriodo)}>
                <SelectTrigger id="periodo-cargos" className="w-40 bg-background"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
                  {periodos.map((p) => <SelectItem key={p} value={p}>{periodoCorto(p)}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button variant="outline" className="bg-background" onClick={limpiar} disabled={!filtrosActivos}><RotateCcwIcon /> Limpiar</Button>
            </BandaFiltros>

            <div className="overflow-hidden rounded-xl border bg-card" aria-busy={cargos.actualizando}>
              <div className="flex items-center gap-2 border-b px-4 py-3 text-sm font-medium">
                Cargos <span className="rounded-md bg-muted px-1.5 text-xs tabular-nums text-muted-foreground">{datos.total}</span>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Conexión</TableHead>
                    <TableHead>Abonado</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Período</TableHead>
                    <TableHead className="text-right">Monto</TableHead>
                    <TableHead className="text-right">Saldo</TableHead>
                    <TableHead>Vence</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {/* El vacío va dentro de la tabla: la pantalla siempre muestra la tabla, también sin cargos. */}
                  {datos.items.length === 0 && (
                    <TableRow className="hover:bg-transparent">
                      <TableCell colSpan={9} className="p-0 whitespace-normal">
                        {filtrosActivos
                          ? <EstadoVacio icono={SearchXIcon} titulo="Ningún cargo coincide" descripcion="Probá con otra búsqueda o quitá los filtros." accion={<Button variant="outline" onClick={limpiar}>Limpiar filtros</Button>} />
                          : <EstadoVacio icono={ReceiptTextIcon} titulo="Aún no hay cargos" descripcion="Todavía no hay cargos registrados en esta junta. Cuando se emitan, aparecerán aquí." />}
                      </TableCell>
                    </TableRow>
                  )}
                  {datos.items.map((c) => {
                    const vencido = c.estado !== "anulado" && c.saldo !== "0.00" && c.fechaVencimiento < hoy
                    return (
                      <TableRow key={c.cargoId} className={c.estado === "anulado" ? "text-muted-foreground" : ""}>
                        <TableCell className="font-mono text-sm">{c.conexionCodigo}</TableCell>
                        <TableCell className="font-medium">{c.abonadoNombre}</TableCell>
                        <TableCell><Badge variant="outline">{ETIQUETA_TIPO_CARGO[c.tipo]}</Badge></TableCell>
                        <TableCell>{c.periodo ? periodoCorto(c.periodo) : "—"}</TableCell>
                        <TableCell className="text-right tabular-nums">{lempiras(c.monto)}</TableCell>
                        <TableCell className="text-right tabular-nums">{lempiras(c.saldo)}</TableCell>
                        <TableCell className={vencido ? "font-medium text-destructive" : ""}>
                          {fechaCorta(c.fechaVencimiento)}{vencido && <span className="sr-only"> (vencido)</span>}
                        </TableCell>
                        <TableCell><Badge variant={VARIANTE_ESTADO_CARGO[c.estado]}>{ETIQUETA_ESTADO_CARGO[c.estado]}</Badge></TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="icon" className="size-8" onClick={() => abrir(c.cargoId)}>
                            <EyeIcon /><span className="sr-only">Ver el cargo {c.cargoId} de {c.abonadoNombre}</span>
                          </Button>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
              <PiePaginacion total={datos.total} pagina={pagina} porPagina={porPagina} nombre="cargos" onPagina={setPagina} onPorPagina={setPorPagina} />
            </div>
          </>
        )}
      </EstadoModulo>

      {seleccion && <CargoDrawer key={seleccion.clave} cargoId={seleccion.id} open={abierto} onOpenChange={setAbierto} />}
    </div>
  )
}
