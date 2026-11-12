import * as React from "react"
import { BadgePercentIcon, EyeIcon, HandCoinsIcon, RotateCcwIcon, SnowflakeIcon, UsersIcon } from "lucide-react"

import { Buscador, Indicador, PiePaginacion } from "@/components/cobros/bloques"
import { DemoBadge } from "@/components/demo-badge"
import { EstadoModulo } from "@/components/modulo-estado"
import { TarifaConexionDrawer } from "@/components/tarifas/tarifa-conexion-drawer"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useDebounced } from "@/hooks/use-debounced"
import { useModuloJunta } from "@/hooks/use-modulo"
import { useOpcionesCatalogo } from "@/hooks/use-opciones-catalogo"
import { fuenteConexionesTarifa } from "@/lib/demo/fuentes"
import { conexionesTarifaRespuestaSchema } from "@/lib/modulos/contratos"
import { aCentavos, fechaCorta, lempiras } from "@/lib/modulos/formato"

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
    fuente: fuenteConexionesTarifa,
  })
  const opciones = useOpcionesCatalogo(conexiones.esDemo)
  const datos = conexiones.data
  const filtrosActivos = busqueda !== "" || tarifa !== "todas" || excepcion !== "todas" || perfil !== "todos" || sector !== "todos"
  const alElegir = (poner: (valor: string) => void) => (valor: string) => { poner(valor); setPagina(0) }
  const limpiar = () => { setBusqueda(""); setTarifa("todas"); setExcepcion("todas"); setPerfil("todos"); setSector("todos"); setPagina(0) }
  const abrir = (id: number) => { setSeleccion((s) => ({ id, clave: (s?.clave ?? 0) + 1 })); setAbierto(true) }
  const proyeccion = datos ? aCentavos(datos.resumen.proyeccionMensual) : 0

  return (
    <div className="flex flex-col gap-4 px-4 lg:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="max-w-3xl text-muted-foreground">
          Tarifa que se aplica a cada conexión según la edad del abonado, la cisterna y las excepciones autorizadas. Las tarifas en sí se administran en Catálogos.
        </p>
        {conexiones.esDemo && <DemoBadge />}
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

            <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
              <div className="flex min-w-0 flex-col gap-4">
                <div className="flex flex-wrap items-center gap-2" role="search" aria-label="Filtros de tarifa por conexión">
                  <Buscador etiqueta="Buscar conexión" placeholder="Buscar por código o abonado…" valor={busqueda} onCambio={(v) => { setBusqueda(v); setPagina(0) }} />
                  <Select value={tarifa} onValueChange={alElegir(setTarifa)}>
                    <SelectTrigger aria-label="Tarifa"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todas">Tarifa: todas</SelectItem>
                      {opciones.tipos.map((t) => <SelectItem key={t.id} value={String(t.id)}>{t.nombre}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Select value={excepcion} onValueChange={alElegir(setExcepcion)}>
                    <SelectTrigger aria-label="Excepción"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todas">Excepción: todas</SelectItem><SelectItem value="con">Con excepción</SelectItem><SelectItem value="sin">Sin excepción</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={perfil} onValueChange={alElegir(setPerfil)}>
                    <SelectTrigger aria-label="Perfil"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todos">Perfil: todos</SelectItem><SelectItem value="tercera">Tercera edad</SelectItem><SelectItem value="cisterna">Con cisterna</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={sector} onValueChange={alElegir(setSector)}>
                    <SelectTrigger aria-label="Sector"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todos">Todos los sectores</SelectItem>
                      {opciones.sectores.map((s) => <SelectItem key={s.id} value={String(s.id)}>{s.nombre}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Button variant="outline" onClick={limpiar} disabled={!filtrosActivos}><RotateCcwIcon /> Limpiar</Button>
                </div>

                <Card className="py-0">
                  <div aria-busy={conexiones.actualizando}>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Conexión</TableHead><TableHead>Abonado</TableHead><TableHead>Nacimiento</TableHead><TableHead>Edad</TableHead>
                          <TableHead>Perfil</TableHead><TableHead>Tarifa</TableHead><TableHead className="text-right">Monto</TableHead>
                          <TableHead className="text-right"><span className="sr-only">Acciones</span></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {datos.items.length === 0 && (
                          <TableRow><TableCell colSpan={8} className="py-8 text-center text-muted-foreground">
                            {filtrosActivos ? "Ninguna conexión coincide con los filtros." : "Todavía no hay conexiones en esta junta."}
                          </TableCell></TableRow>
                        )}
                        {datos.items.map((c) => (
                          <TableRow key={c.conexionId}>
                            <TableCell className="font-mono text-sm">{c.codigo}</TableCell>
                            <TableCell className="font-medium">{c.abonado}</TableCell>
                            <TableCell className="tabular-nums">{c.fechaNacimiento ? fechaCorta(c.fechaNacimiento) : "—"}</TableCell>
                            <TableCell className="tabular-nums">{c.edad ?? "—"}</TableCell>
                            <TableCell className="flex flex-wrap gap-1">
                              {c.esTerceraEdad && <Badge variant="secondary">Tercera edad</Badge>}
                              {c.tieneCisterna && <Badge variant="secondary">Cisterna</Badge>}
                              {!c.esTerceraEdad && !c.tieneCisterna && <span className="text-muted-foreground">—</span>}
                            </TableCell>
                            <TableCell>
                              {c.tarifa ? <Badge variant="outline">{c.tarifa}</Badge> : <Badge variant="destructive">Sin tarifa</Badge>}
                              {c.tieneExcepcion && <Badge className="ml-1">Excepción</Badge>}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">{c.montoVigente ? lempiras(c.montoVigente) : "—"}</TableCell>
                            <TableCell className="text-right">
                              <Button variant="ghost" size="icon" className="size-8" onClick={() => abrir(c.conexionId)}>
                                <EyeIcon /><span className="sr-only">Ver la tarifa de la conexión {c.codigo}</span>
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                  <PiePaginacion total={datos.total} pagina={pagina} porPagina={porPagina} nombre="conexiones" onPagina={setPagina} onPorPagina={setPorPagina} />
                </Card>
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
                      const parte = proyeccion > 0 ? Math.round((aCentavos(t.montoTotal) * 100) / proyeccion) : 0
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
