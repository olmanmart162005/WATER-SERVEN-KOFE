import * as React from "react"
import { BadgePercentIcon, EyeIcon, HandCoinsIcon, PlugZapIcon, RotateCcwIcon, SearchIcon, SearchXIcon, SnowflakeIcon, UsersIcon } from "lucide-react"

import { Indicador, PiePaginacion } from "@/components/cobros/bloques"
import { EstadoModulo } from "@/components/modulo-estado"
import { EstadoVacio } from "@/components/estado-vacio"
import { BandaFiltros } from "@/components/tabla/banda-filtros"
import { AccionesFila } from "@/components/acciones-fila"
import { filaClicable } from "@/lib/fila-clicable"
import { TarifaConexionDrawer } from "@/components/tarifas/tarifa-conexion-drawer"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useDebounced } from "@/hooks/use-debounced"
import { useModuloJunta } from "@/hooks/use-modulo"
import { useOpcionesCatalogo } from "@/hooks/use-opciones-catalogo"
import { conexionesTarifaRespuestaSchema } from "@/lib/modulos/contratos"
import { aCentavos, porcentajeDinero, fechaCorta, lempiras } from "@/lib/modulos/formato"

export default function TarifasConexionesPage() {
  const [busqueda, setBusqueda] = React.useState("")
  const [tarifa, setTarifa] = React.useState("todas")
  const [excepcion, setExcepcion] = React.useState("todas")
  const [perfil, setPerfil] = React.useState("todos")
  const [sector, setSector] = React.useState("todos")
  const [porPagina, setPorPagina] = React.useState(8)
  const [pagina, setPagina] = React.useState(0)
  const [seleccion, setSeleccion] = React.useState<{ id: number; clave: number } | null>(null)
  const [abierto, setAbierto] = React.useState(false)
  const texto = useDebounced(busqueda.trim(), 300)

  const conexiones = useModuloJunta({
    permiso: "catalogos.ver",
    sub: "/conexiones-tarifa",
    consulta: {
      q: texto || undefined, tipoTarifaId: tarifa === "todas" ? undefined : tarifa, excepcion: excepcion === "todas" ? undefined : excepcion === "con",
      terceraEdad: perfil === "tercera" ? true : undefined, cisterna: perfil === "cisterna" ? true : undefined,
      sectorId: sector === "todos" ? undefined : sector, limit: porPagina, offset: pagina * porPagina,
    },
    schema: conexionesTarifaRespuestaSchema,
  })
  const opciones = useOpcionesCatalogo()
  const datos = conexiones.data
  const filtrosActivos = busqueda !== "" || tarifa !== "todas" || excepcion !== "todas" || perfil !== "todos" || sector !== "todos"
  const alElegir = (poner: (valor: string) => void) => (valor: string) => { poner(valor); setPagina(0) }
  const limpiar = () => { setBusqueda(""); setTarifa("todas"); setExcepcion("todas"); setPerfil("todos"); setSector("todos"); setPagina(0) }
  const abrir = (id: number) => { setSeleccion((s) => ({ id, clave: (s?.clave ?? 0) + 1 })); setAbierto(true) }
  const proyeccion = datos ? aCentavos(datos.resumen.proyeccionMensual) : 0n

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 lg:px-6">
      <div className="space-y-1 pt-1">
        <h1 className="text-2xl font-semibold tracking-tight">Tarifa por conexión</h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          Tarifa que se aplica a cada conexión según la edad del abonado, la cisterna y las excepciones autorizadas. Las tarifas en sí se administran en Catálogos.
        </p>
      </div>

      <EstadoModulo origen={conexiones.origen} error={conexiones.error} nombre="la tarifa por conexión" onReintentar={conexiones.reload}>
        {datos && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Indicador titulo="Conexiones facturables" valor={String(datos.resumen.conexiones)} detalle="Conexiones activas" icono={UsersIcon} />
              <Indicador titulo="Proyección mensual" valor={lempiras(datos.resumen.proyeccionMensual)} detalle="Si todas pagan su mensualidad" icono={HandCoinsIcon} />
              <Indicador titulo="Con excepción" valor={String(datos.resumen.conExcepcion)} detalle="Tarifa propia de la conexión" icono={BadgePercentIcon} />
              <Indicador titulo="Tercera edad · Cisterna" valor={`${datos.resumen.terceraEdad} · ${datos.resumen.conCisterna}`} detalle="Conexiones con ese perfil" icono={SnowflakeIcon} />
            </div>

            {/* Banda de filtrado con rayado, igual que en Administración. */}
            <BandaFiltros etiqueta="Filtros de tarifa por conexión">
              <InputGroup className="min-w-48 flex-1 bg-background sm:max-w-xs">
                <InputGroupAddon><SearchIcon aria-hidden="true" /></InputGroupAddon>
                <InputGroupInput aria-label="Buscar conexión" placeholder="Buscar por código o abonado…" value={busqueda} onChange={(e) => { setBusqueda(e.target.value); setPagina(0) }} />
              </InputGroup>
              <label htmlFor="tarifa-conexiones" className="text-xs text-muted-foreground">Tarifa</label>
              <Select value={tarifa} onValueChange={alElegir(setTarifa)}>
                <SelectTrigger id="tarifa-conexiones" className="w-44 bg-background"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="todas">Todas las tarifas</SelectItem>
                  {opciones.tipos.map((t) => <SelectItem key={t.id} value={String(t.id)}>{t.nombre}</SelectItem>)}
                </SelectContent>
              </Select>
              <label htmlFor="excepcion-conexiones" className="text-xs text-muted-foreground">Excepción</label>
              <Select value={excepcion} onValueChange={alElegir(setExcepcion)}>
                <SelectTrigger id="excepcion-conexiones" className="w-40 bg-background"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="todas">Todas</SelectItem><SelectItem value="con">Con excepción</SelectItem><SelectItem value="sin">Sin excepción</SelectItem>
                </SelectContent>
              </Select>
              <label htmlFor="perfil-conexiones" className="text-xs text-muted-foreground">Perfil</label>
              <Select value={perfil} onValueChange={alElegir(setPerfil)}>
                <SelectTrigger id="perfil-conexiones" className="w-40 bg-background"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem><SelectItem value="tercera">Tercera edad</SelectItem><SelectItem value="cisterna">Con cisterna</SelectItem>
                </SelectContent>
              </Select>
              <label htmlFor="sector-conexiones" className="text-xs text-muted-foreground">Sector</label>
              <Select value={sector} onValueChange={alElegir(setSector)}>
                <SelectTrigger id="sector-conexiones" className="w-44 bg-background"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos los sectores</SelectItem>
                  {opciones.sectores.map((s) => <SelectItem key={s.id} value={String(s.id)}>{s.nombre}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button variant="outline" className="bg-background" onClick={limpiar} disabled={!filtrosActivos}><RotateCcwIcon /> Limpiar</Button>
            </BandaFiltros>

            <div className="grid flex-1 gap-4 lg:grid-cols-[1fr_20rem]">
              <div className="flex min-w-0 flex-col gap-4">
                {datos.items.length === 0 ? (
                  filtrosActivos
                    ? <EstadoVacio icono={SearchXIcon} titulo="Ninguna conexión coincide" descripcion="Prueba con otra búsqueda o quita los filtros." accion={<Button variant="outline" onClick={limpiar}>Limpiar filtros</Button>} />
                    : <EstadoVacio icono={PlugZapIcon} titulo="Aún no hay conexiones" descripcion="Todavía no hay conexiones en esta junta. Cuando se registren, aparecerán aquí con su tarifa." />
                ) : (
                  <div className="overflow-hidden rounded-xl border bg-card" aria-busy={conexiones.actualizando}>
                    <div className="flex items-center gap-2 border-b px-4 py-3 text-sm font-medium">
                      Conexiones <span className="rounded-md bg-muted px-1.5 text-xs tabular-nums text-muted-foreground">{datos.total}</span>
                    </div>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Conexión</TableHead><TableHead>Abonado</TableHead><TableHead>Nacimiento</TableHead><TableHead>Edad</TableHead>
                          <TableHead>Perfil</TableHead><TableHead>Tarifa</TableHead><TableHead className="text-right">Monto</TableHead>
                          <TableHead className="text-right">Acciones</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {datos.items.map((c) => (
                          <TableRow key={c.conexionId} {...filaClicable(() => abrir(c.conexionId))}>
                            <TableCell className="font-mono text-sm">{c.codigo}</TableCell>
                            <TableCell className="font-medium">{c.abonado}</TableCell>
                            <TableCell className="tabular-nums">{c.fechaNacimiento ? fechaCorta(c.fechaNacimiento) : "—"}</TableCell>
                            <TableCell className="tabular-nums">{c.edad ?? "—"}</TableCell>
                            <TableCell>
                              <div className="flex flex-wrap gap-1">
                                {c.esTerceraEdad && <Badge variant="secondary">Tercera edad</Badge>}
                                {c.tieneCisterna && <Badge variant="secondary">Cisterna</Badge>}
                                {!c.esTerceraEdad && !c.tieneCisterna && <span className="text-muted-foreground">—</span>}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-wrap gap-1">
                                {c.tarifa ? <Badge variant="outline">{c.tarifa}</Badge> : <Badge variant="destructive">Sin tarifa</Badge>}
                                {c.tieneExcepcion && <Badge>Excepción</Badge>}
                              </div>
                            </TableCell>
                            <TableCell className="text-right tabular-nums">{c.montoVigente ? lempiras(c.montoVigente) : "—"}</TableCell>
                            <TableCell className="text-right">
                              <AccionesFila nombre={`la conexión ${c.codigo}`} acciones={[{ etiqueta: "Ver tarifa", icono: EyeIcon, onSelect: () => abrir(c.conexionId) }]} />
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    <PiePaginacion total={datos.total} pagina={pagina} porPagina={porPagina} nombre="conexiones" onPagina={setPagina} onPorPagina={setPorPagina} />
                  </div>
                )}
              </div>

              <Card className="h-fit">
                <CardHeader>
                  <CardTitle>Resumen tarifario</CardTitle>
                  <CardDescription>Proyección mensual de las conexiones activas.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <p className="text-3xl font-semibold tabular-nums">{lempiras(datos.resumen.proyeccionMensual)}</p>
                  <ul className="flex flex-col gap-3" aria-label="Proyección por tarifa">
                    {datos.resumen.porTarifa.map((t) => {
                      const parte = proyeccion > 0 ? Number(porcentajeDinero(aCentavos(t.montoTotal), proyeccion)) : 0
                      return (
                        <li key={t.tarifa} className="flex flex-col gap-1.5">
                          <div className="flex items-baseline justify-between gap-2 text-sm">
                            <span className="font-medium">{t.tarifa}</span>
                            <span className="tabular-nums">{lempiras(t.montoTotal)}</span>
                          </div>
                          <Progress value={parte} aria-label={`${t.tarifa}: ${parte}% de la proyección`} />
                          <p className="text-xs text-muted-foreground">{t.conexiones} conexiones{t.montoMensual ? ` · ${lempiras(t.montoMensual)} c/u` : ""}</p>
                        </li>
                      )
                    })}
                  </ul>
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </EstadoModulo>

      {seleccion && <TarifaConexionDrawer key={seleccion.clave} conexionId={seleccion.id} open={abierto} onOpenChange={setAbierto} />}
    </div>
  )
}
