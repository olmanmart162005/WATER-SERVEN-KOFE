import * as React from "react"
import { BellOffIcon, CalendarClockIcon, PencilIcon, PlusIcon, RotateCcwIcon, SquareCheckBigIcon, ZapOffIcon } from "lucide-react"
import { avisarError, avisarExito } from "@/lib/avisar"

import { useAuth } from "@/components/auth-provider"
import { Buscador, Indicador, PiePaginacion } from "@/components/cobros/bloques"
import { DemoBadge } from "@/components/demo-badge"
import { EstadoModulo } from "@/components/modulo-estado"
import { InterrupcionDrawer } from "@/components/servicio/interrupcion-drawer"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useDebounced } from "@/hooks/use-debounced"
import { useAccionJunta, useModuloJunta } from "@/hooks/use-modulo"
import { useOpcionesCatalogo } from "@/hooks/use-opciones-catalogo"
import { api, jsonBody } from "@/lib/api"
import { almacenDemo, demoOpsServicio, fuenteInterrupciones } from "@/lib/demo/fuentes"
import { interrupcionesRespuestaSchema, type Interrupcion } from "@/lib/modulos/contratos"
import { avisarDemo } from "@/lib/modulos/fuente"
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
  const ejecutar = useAccionJunta(almacenDemo)

  const lista = useModuloJunta({
    permiso: "servicio.ver",
    sub: "/interrupciones",
    consulta: {
      q: texto || undefined, estado: estado === "todas" ? undefined : estado, programada: tipo === "todos" ? undefined : tipo === "programada",
      sectorId: sector === "todos" ? undefined : sector, desde: desde || undefined, hasta: hasta || undefined, limit: porPagina, offset: pagina * porPagina,
    },
    schema: interrupcionesRespuestaSchema,
    fuente: fuenteInterrupciones,
  })
  const opciones = useOpcionesCatalogo(lista.esDemo)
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
        esDemo: lista.esDemo,
        real: (base) => api(`${base}/interrupciones/${i.interrupcionId}`, { method: "PATCH", body: jsonBody({ fechaFin: fin }) }),
        demo: (e) => demoOpsServicio!.editarInterrupcion(e, i.interrupcionId, {
          calleId: i.calleId, motivo: i.motivo, programada: i.programada, fechaInicio: i.fechaInicio, fechaFin: fin, notificada: i.notificada, medioNotificacion: i.medioNotificacion ?? "",
        }),
      })
      if (lista.esDemo) avisarDemo()
      else avisarExito("Interrupción finalizada")
    } catch (razon) {
      avisarError("No se pudo finalizar la interrupción", razon)
    } finally {
      setOcupada(null)
    }
  }

  return (
    <div className="flex flex-col gap-4 px-4 lg:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="max-w-3xl text-muted-foreground">Cortes del servicio por calle, programados o por fallas, y el aviso que se dio a los abonados.</p>
        <div className="flex flex-wrap items-center gap-2">
          {lista.esDemo && <DemoBadge />}
          {puedeEditar && <Button onClick={() => abrir(null)}><PlusIcon /> Registrar interrupción</Button>}
        </div>
      </div>

      <EstadoModulo origen={lista.origen} error={lista.error} nombre="las interrupciones" onReintentar={lista.reload}>
        {datos && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Indicador titulo="En curso" valor={String(datos.resumen.enCurso)} alerta={datos.resumen.enCurso > 0} detalle="Calles sin servicio ahora" icono={ZapOffIcon} />
              <Indicador titulo="Programadas" valor={String(datos.resumen.programadas)} detalle="Cortes por venir" icono={CalendarClockIcon} />
              <Indicador titulo="Sin avisar" valor={String(datos.resumen.sinNotificar)} alerta={datos.resumen.sinNotificar > 0} detalle="Abiertas sin aviso a los abonados" icono={BellOffIcon} />
            </div>

            <div className="flex flex-col gap-3" role="search" aria-label="Filtros de interrupciones">
              <div className="flex flex-wrap items-center gap-2">
                <Buscador etiqueta="Buscar interrupción" placeholder="Buscar por motivo, calle o sector…" valor={busqueda} onCambio={(v) => { setBusqueda(v); setPagina(0) }} />
                <Select value={estado} onValueChange={alElegir(setEstado)}>
                  <SelectTrigger aria-label="Estado"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="todas">Estado: todas</SelectItem><SelectItem value="abierta">Abiertas</SelectItem><SelectItem value="cerrada">Finalizadas</SelectItem></SelectContent>
                </Select>
                <Select value={tipo} onValueChange={alElegir(setTipo)}>
                  <SelectTrigger aria-label="Tipo"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="todos">Tipo: todos</SelectItem><SelectItem value="programada">Programadas</SelectItem><SelectItem value="imprevista">Imprevistas</SelectItem></SelectContent>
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
                <Field className="w-44"><FieldLabel htmlFor="desde-interrupcion">Desde</FieldLabel><Input id="desde-interrupcion" type="date" value={desde} onChange={(e) => { setDesde(e.target.value); setPagina(0) }} /></Field>
                <Field className="w-44"><FieldLabel htmlFor="hasta-interrupcion">Hasta</FieldLabel><Input id="hasta-interrupcion" type="date" value={hasta} onChange={(e) => { setHasta(e.target.value); setPagina(0) }} aria-invalid={fechasInvertidas} /></Field>
                <Button variant="outline" onClick={limpiar} disabled={!filtrosActivos}><RotateCcwIcon /> Limpiar</Button>
                {fechasInvertidas && <p role="alert" className="text-sm text-destructive">La fecha «desde» no puede ser posterior a «hasta».</p>}
              </div>
            </div>

            <Card className="py-0">
              <div aria-busy={lista.actualizando}>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Inicio</TableHead><TableHead>Fin</TableHead><TableHead>Calle y sector</TableHead><TableHead>Motivo</TableHead>
                      <TableHead>Tipo</TableHead><TableHead>Aviso</TableHead><TableHead>Situación</TableHead>
                      <TableHead className="text-right"><span className="sr-only">Acciones</span></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {datos.items.length === 0 && (
                      <TableRow><TableCell colSpan={8} className="py-8 text-center text-muted-foreground">
                        {filtrosActivos ? "Ninguna interrupción coincide con los filtros." : "Todavía no hay interrupciones registradas."}
                      </TableCell></TableRow>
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
            </Card>
          </>
        )}
      </EstadoModulo>

      {drawer && <InterrupcionDrawer key={drawer.clave} open={abierto} onOpenChange={setAbierto} interrupcion={drawer.item} esDemo={lista.esDemo} />}
    </div>
  )
}
