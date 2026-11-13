import * as React from "react"
import { useSearchParams } from "react-router"
import { ArrowDownLeftIcon, ArrowUpRightIcon, EyeIcon, LandmarkIcon, ListChecksIcon, PlusIcon, RotateCcwIcon } from "lucide-react"

import { useAuth } from "@/components/auth-provider"
import { Buscador, Indicador, PiePaginacion } from "@/components/cobros/bloques"
import { DemoBadge } from "@/components/demo-badge"
import { EstadoModulo } from "@/components/modulo-estado"
import { GastoDrawer } from "@/components/finanzas/gasto-drawer"
import { MovimientoDrawer } from "@/components/finanzas/movimiento-drawer"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useDebounced } from "@/hooks/use-debounced"
import { useCategorias, useCuentas } from "@/hooks/use-finanzas"
import { useModuloJunta } from "@/hooks/use-modulo"
import { fuenteMovimientos } from "@/lib/demo/fuentes"
import { movimientosRespuestaSchema } from "@/lib/modulos/contratos"
import { fechaCorta, lempiras } from "@/lib/modulos/formato"

export default function FinanzasMovimientosPage() {
  const auth = useAuth()
  const [parametros] = useSearchParams()
  const [busqueda, setBusqueda] = React.useState("")
  const [tipo, setTipo] = React.useState("todos")
  const [cuentaId, setCuentaId] = React.useState(parametros.get("cuentaId") ?? "todas")
  const [categoriaId, setCategoriaId] = React.useState("todas")
  const [estado, setEstado] = React.useState("todos")
  const [desde, setDesde] = React.useState("")
  const [hasta, setHasta] = React.useState("")
  const [porPagina, setPorPagina] = React.useState(8)
  const [pagina, setPagina] = React.useState(0)
  const [seleccion, setSeleccion] = React.useState<{ id: number; clave: number } | null>(null)
  const [abierto, setAbierto] = React.useState(false)
  const [gasto, setGasto] = React.useState<{ clave: number; abierto: boolean }>({ clave: 0, abierto: false })
  const texto = useDebounced(busqueda.trim(), 300)
  const cuentas = useCuentas()
  const categorias = useCategorias()

  const movimientos = useModuloJunta({
    permiso: "finanzas.ver",
    sub: "/movimientos",
    consulta: {
      q: texto || undefined, tipo: tipo === "todos" ? undefined : tipo, cuentaId: cuentaId === "todas" ? undefined : cuentaId,
      categoriaId: categoriaId === "todas" ? undefined : categoriaId, estado: estado === "todos" ? undefined : estado,
      desde: desde || undefined, hasta: hasta || undefined, limit: porPagina, offset: pagina * porPagina,
    },
    schema: movimientosRespuestaSchema,
    fuente: fuenteMovimientos,
  })
  const datos = movimientos.data
  const fechasInvertidas = desde !== "" && hasta !== "" && desde > hasta
  const filtrosActivos = busqueda !== "" || tipo !== "todos" || cuentaId !== "todas" || categoriaId !== "todas" || estado !== "todos" || desde !== "" || hasta !== ""
  const alElegir = (poner: (valor: string) => void) => (valor: string) => { poner(valor); setPagina(0) }
  const limpiar = () => { setBusqueda(""); setTipo("todos"); setCuentaId("todas"); setCategoriaId("todas"); setEstado("todos"); setDesde(""); setHasta(""); setPagina(0) }
  const abrir = (id: number) => { setSeleccion((s) => ({ id, clave: (s?.clave ?? 0) + 1 })); setAbierto(true) }

  return (
    <div className="flex flex-col gap-4 px-4 lg:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="max-w-3xl text-muted-foreground">Entradas y salidas de dinero de la junta. Los ingresos nacen de los pagos; los gastos se registran aquí.</p>
        <div className="flex flex-wrap items-center gap-2">
          {movimientos.esDemo && <DemoBadge />}
          {auth.can("finanzas.editar") && <Button onClick={() => setGasto((g) => ({ clave: g.clave + 1, abierto: true }))}><PlusIcon /> Registrar gasto</Button>}
        </div>
      </div>

      <EstadoModulo origen={movimientos.origen} error={movimientos.error} nombre="el libro de movimientos" onReintentar={movimientos.reload}>
        {datos && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Indicador titulo="Ingresos" valor={lempiras(datos.resumen.ingresos)} detalle="Movimientos registrados del filtro" icono={ArrowDownLeftIcon} />
              <Indicador titulo="Egresos" valor={lempiras(datos.resumen.egresos)} detalle="Movimientos registrados del filtro" icono={ArrowUpRightIcon} />
              <Indicador titulo="Flujo neto" valor={lempiras(datos.resumen.neto)} alerta={datos.resumen.neto.startsWith("-")} detalle="Ingresos menos egresos" icono={LandmarkIcon} />
              <Indicador titulo="Movimientos" valor={String(datos.total)} detalle="Incluye los anulados si no filtrás" icono={ListChecksIcon} />
            </div>

            <div className="flex flex-col gap-3" role="search" aria-label="Filtros del libro de movimientos">
              <div className="flex flex-wrap items-center gap-2">
                <Buscador etiqueta="Buscar movimiento" placeholder="Buscar por descripción, comprobante o categoría…" valor={busqueda} onCambio={(v) => { setBusqueda(v); setPagina(0) }} />
                <Select value={tipo} onValueChange={alElegir(setTipo)}>
                  <SelectTrigger aria-label="Tipo de movimiento"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="todos">Tipo: todos</SelectItem><SelectItem value="ingreso">Ingresos</SelectItem><SelectItem value="egreso">Egresos</SelectItem></SelectContent>
                </Select>
                <Select value={cuentaId} onValueChange={alElegir(setCuentaId)}>
                  <SelectTrigger aria-label="Cuenta"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todas">Todas las cuentas</SelectItem>
                    {cuentas.data?.map((c) => <SelectItem key={c.cuentaId} value={String(c.cuentaId)}>{c.alias ?? c.banco ?? "Caja"}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={categoriaId} onValueChange={alElegir(setCategoriaId)}>
                  <SelectTrigger aria-label="Categoría"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todas">Todas las categorías</SelectItem>
                    {categorias.data?.map((c) => <SelectItem key={c.categoriaId} value={String(c.categoriaId)}>{c.nombre}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={estado} onValueChange={alElegir(setEstado)}>
                  <SelectTrigger aria-label="Estado"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="todos">Estado: todos</SelectItem><SelectItem value="registrado">Registrados</SelectItem><SelectItem value="anulado">Anulados</SelectItem></SelectContent>
                </Select>
              </div>
              <div className="flex flex-wrap items-end gap-3">
                <Field className="w-44"><FieldLabel htmlFor="desde-mov">Desde</FieldLabel><Input id="desde-mov" type="date" value={desde} onChange={(e) => { setDesde(e.target.value); setPagina(0) }} /></Field>
                <Field className="w-44"><FieldLabel htmlFor="hasta-mov">Hasta</FieldLabel><Input id="hasta-mov" type="date" value={hasta} onChange={(e) => { setHasta(e.target.value); setPagina(0) }} aria-invalid={fechasInvertidas} /></Field>
                <Button variant="outline" onClick={limpiar} disabled={!filtrosActivos}><RotateCcwIcon /> Limpiar</Button>
                {fechasInvertidas && <p role="alert" className="text-sm text-destructive">La fecha «desde» no puede ser posterior a «hasta».</p>}
              </div>
            </div>

            <Card className="py-0">
              <div aria-busy={movimientos.actualizando}>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Fecha</TableHead><TableHead>Categoría</TableHead><TableHead>Descripción</TableHead><TableHead>Cuenta</TableHead>
                      <TableHead>Comprobante</TableHead><TableHead className="text-right">Monto</TableHead><TableHead>Estado</TableHead>
                      <TableHead className="text-right"><span className="sr-only">Acciones</span></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {datos.items.length === 0 && (
                      <TableRow><TableCell colSpan={8} className="py-8 text-center text-muted-foreground">
                        {filtrosActivos ? "Ningún movimiento coincide con los filtros." : "Todavía no hay movimientos en el libro."}
                      </TableCell></TableRow>
                    )}
                    {datos.items.map((m) => (
                      <TableRow key={m.movimientoId} className={m.estado === "anulado" ? "text-muted-foreground line-through" : ""}>
                        <TableCell className="tabular-nums">{fechaCorta(m.fecha)}</TableCell>
                        <TableCell><Badge variant={m.tipoMovimiento === "ingreso" ? "default" : "secondary"}>{m.categoria}</Badge></TableCell>
                        <TableCell className="max-w-72 truncate" title={m.descripcion}>{m.descripcion}</TableCell>
                        <TableCell>{m.cuentaAlias ?? m.banco ?? "—"}</TableCell>
                        <TableCell className="font-mono text-sm">{m.comprobanteRef ?? "—"}</TableCell>
                        <TableCell className={`text-right tabular-nums ${m.tipoMovimiento === "ingreso" ? "text-success" : ""}`}>
                          {m.tipoMovimiento === "ingreso" ? "+" : "−"} {lempiras(m.monto)}
                        </TableCell>
                        <TableCell>{m.estado === "anulado" ? <Badge variant="destructive">Anulado</Badge> : <Badge variant="outline">Registrado</Badge>}</TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="icon" className="size-8" onClick={() => abrir(m.movimientoId)}>
                            <EyeIcon /><span className="sr-only">Ver el movimiento {m.movimientoId}</span>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <PiePaginacion total={datos.total} pagina={pagina} porPagina={porPagina} nombre="movimientos" onPagina={setPagina} onPorPagina={setPorPagina} />
            </Card>
          </>
        )}
      </EstadoModulo>

      {seleccion && <MovimientoDrawer key={seleccion.clave} movimientoId={seleccion.id} open={abierto} onOpenChange={setAbierto} />}
      <GastoDrawer key={gasto.clave} open={gasto.abierto} onOpenChange={(o) => setGasto((g) => ({ ...g, abierto: o }))} esDemo={movimientos.esDemo} />
    </div>
  )
}
