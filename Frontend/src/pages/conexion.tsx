import * as React from "react"
import { ArrowLeftIcon, ArrowRightIcon, PencilIcon, PlusIcon } from "lucide-react"
import { Link, useParams, useSearchParams } from "react-router"
import { CambiarEstadoDrawer, ConexionEditarDrawer, type AccionConexion } from "@/components/abonado-drawers"
import { useAuth } from "@/components/auth-provider"
import { useCatalogos } from "@/components/catalogos-provider"
import { EstadoModulo } from "@/components/modulo-estado"
import { PagoDrawer } from "@/components/pago-drawer"
import { ReciboDrawer } from "@/components/cobros/recibo-drawer"
import { PiePaginacion } from "@/components/cobros/bloques"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useConexionPorCodigo, useOperacion } from "@/hooks/use-abonados-api"
import { abonadoSchema, historialConexionSchema, ESTADO_CONEXION, type ConexionDetalleApi, type ReconexionApi } from "@/lib/modulos/contratos-operacion"
import { cargosRespuestaSchema, pagosRespuestaSchema, conexionTarifaDetalleSchema } from "@/lib/modulos/contratos"
import { ETIQUETA_ESTADO_CARGO, ETIQUETA_METODO, ETIQUETA_TIPO_CARGO, ETIQUETA_VERIFICACION, VARIANTE_ESTADO_CARGO, VARIANTE_ESTADO_CONEXION, VARIANTE_VERIFICACION } from "@/lib/modulos/etiquetas"
import { fechaCorta, fechaHora, lempiras } from "@/lib/modulos/formato"

const PESTANAS = [
  ["datos", "Datos"], ["cuenta", "Estado de cuenta"], ["pagos", "Pagos"], ["historial", "Historial de estados"],
  ["asistencias", "Asistencias"], ["reclamos", "Reclamos"], ["talonarios", "Talonarios"],
] as const

function HistorialConexion({ conexionId }: { conexionId: number }) {
  const auth = useAuth()
  const [pagina, setPagina] = React.useState(0)
  const porPagina = 8
  const historial = useOperacion("bitacora.ver", "/bitacora", historialConexionSchema, {
    tabla: "conexiones", registroId: conexionId, limit: porPagina + 1, offset: pagina * porPagina,
  })
  if (!auth.can("bitacora.ver")) {
    return <p role="alert" className="text-muted-foreground">El historial no está disponible para su rol.</p>
  }
  const eventos = historial.data?.slice(0, porPagina) ?? []
  return <EstadoModulo origen={historial.origen} error={historial.error} nombre="el historial" onReintentar={historial.reload}>
    {historial.data && <Card>
      <CardHeader><CardTitle>Historial de estados</CardTitle></CardHeader>
      <CardContent className="px-0">
        <Table aria-busy={historial.actualizando}>
          <TableHeader><TableRow><TableHead>Fecha</TableHead><TableHead>Acción</TableHead><TableHead>Usuario</TableHead></TableRow></TableHeader>
          <TableBody>
            {eventos.length === 0 && <TableRow><TableCell colSpan={3}>Sin cambios registrados.</TableCell></TableRow>}
            {eventos.map(evento => <TableRow key={evento.id}>
              <TableCell>{fechaHora(evento.fecha.replace(" ", "T").replace(/([+-]\d{2})$/, "$1:00"))}</TableCell>
              <TableCell>{evento.accion}</TableCell>
              <TableCell>{evento.usuarioId === null ? "Sistema" : `Usuario #${evento.usuarioId}`}</TableCell>
            </TableRow>)}
          </TableBody>
        </Table>
      </CardContent>
      <CardFooter className="flex items-center justify-between gap-3">
        <p role="status">{historial.actualizando ? "Cargando el historial…" : `Página ${pagina + 1}`}</p>
        <div className="flex gap-2">
          <Button variant="outline" disabled={pagina === 0 || historial.actualizando} onClick={() => setPagina(pagina - 1)}>Anterior</Button>
          <Button variant="outline" disabled={historial.data.length <= porPagina || historial.actualizando} onClick={() => setPagina(pagina + 1)}>Siguiente</Button>
        </div>
      </CardFooter>
    </Card>}
  </EstadoModulo>
}

function CuentaConexion({ conexion }: { conexion: ConexionDetalleApi }) {
  const [pagina, setPagina] = React.useState(0)
  const [porPagina, setPorPagina] = React.useState(8)
  const cargos = useOperacion("cobros.ver", "/cargos", cargosRespuestaSchema, { conexionId: conexion.conexionId, limit: porPagina, offset: pagina * porPagina })
  return <div className="flex flex-col gap-4">
    <div className="grid gap-4 md:grid-cols-3">
      <Card>
        <CardHeader>
          <CardDescription>Total cargado</CardDescription>
          <CardTitle className="text-2xl tabular-nums">{lempiras(conexion.totalCargado)}</CardTitle>
        </CardHeader>
      </Card>
      <Card>
        <CardHeader>
          <CardDescription>Total pagado</CardDescription>
          <CardTitle className="text-2xl tabular-nums">{lempiras(conexion.totalPagado)}</CardTitle>
        </CardHeader>
      </Card>
      <Card>
        <CardHeader>
          <CardDescription>Saldo pendiente</CardDescription>
          <CardTitle className="text-2xl tabular-nums">{lempiras(conexion.saldoPendiente)}</CardTitle>
        </CardHeader>
      </Card>
    </div>
    <EstadoModulo origen={cargos.origen} error={cargos.error} nombre="los cargos" onReintentar={cargos.reload}>
      {cargos.data && <Card>
        <CardHeader>
          <CardTitle>Cargos</CardTitle>
          <CardDescription>{cargos.data.total} cargos · {conexion.mesesAdeudados} mensualidades adeudadas</CardDescription>
        </CardHeader>
        <CardContent className="px-0">
          <div aria-busy={cargos.actualizando}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Concepto</TableHead>
                  <TableHead>Emisión</TableHead>
                  <TableHead>Vence</TableHead>
                  <TableHead className="text-right">Monto</TableHead>
                  <TableHead className="text-right">Saldo</TableHead>
                  <TableHead className="pr-6">Estado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>{cargos.data.items.length === 0 && <TableRow>
                <TableCell colSpan={6} className="py-12 text-center text-muted-foreground">Esta conexión todavía no tiene cargos.</TableCell>
              </TableRow>}
                {cargos.data.items.map(c => <TableRow key={c.cargoId}>
                  <TableCell className="pl-6 font-medium">{c.descripcion ?? ETIQUETA_TIPO_CARGO[c.tipo]}</TableCell>
                  <TableCell>{fechaCorta(c.fechaEmision)}</TableCell>
                  <TableCell>{fechaCorta(c.fechaVencimiento)}</TableCell>
                  <TableCell className="text-right tabular-nums">{lempiras(c.monto)}</TableCell>
                  <TableCell className="text-right tabular-nums">{lempiras(c.saldo)}</TableCell>
                  <TableCell className="pr-6">
                    <Badge variant={VARIANTE_ESTADO_CARGO[c.estado]}>{ETIQUETA_ESTADO_CARGO[c.estado]}</Badge>
                  </TableCell>
                </TableRow>)}
              </TableBody>
            </Table>
          </div>
          <PiePaginacion
            total={cargos.data.total}
            pagina={pagina}
            porPagina={porPagina}
            nombre="cargos"
            onPagina={setPagina}
            onPorPagina={setPorPagina}
          />
        </CardContent>
      </Card>}
    </EstadoModulo>
  </div>
}

function PagosConexion({ conexionId, onVer }: { conexionId: number; onVer: (pagoId: number) => void }) {
  const [pagina, setPagina] = React.useState(0)
  const [porPagina, setPorPagina] = React.useState(8)
  const pagos = useOperacion("cobros.ver", "/pagos", pagosRespuestaSchema, { conexionId, limit: porPagina, offset: pagina * porPagina })
  return <EstadoModulo origen={pagos.origen} error={pagos.error} nombre="los pagos" onReintentar={pagos.reload}>
    {pagos.data && <Card>
      <CardHeader>
        <CardTitle>Pagos</CardTitle>
        <CardDescription>{pagos.data.total} pagos registrados</CardDescription>
      </CardHeader>
      <CardContent className="px-0">
        <div aria-busy={pagos.actualizando}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-6">Fecha</TableHead>
                <TableHead>Recibo</TableHead>
                <TableHead>Referencia</TableHead>
                <TableHead>Método</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead>Verificación</TableHead>
                <TableHead className="pr-6">Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>{pagos.data.items.length === 0 && <TableRow>
              <TableCell colSpan={7} className="py-12 text-center text-muted-foreground">Esta conexión todavía no tiene pagos.</TableCell>
            </TableRow>}
              {pagos.data.items.map(p => <TableRow key={p.pagoId}>
                <TableCell className="pl-6">{fechaCorta(p.fechaPago)}</TableCell>
                <TableCell>
                  <Button variant="link" onClick={() => onVer(p.pagoId)}>{p.numeroRecibo}</Button>
                </TableCell>
                <TableCell>{p.referenciaComprobante ?? "—"}</TableCell>
                <TableCell>{ETIQUETA_METODO[p.metodo]}</TableCell>
                <TableCell className="text-right tabular-nums">{lempiras(p.total)}</TableCell>
                <TableCell>
                  <Badge variant={VARIANTE_VERIFICACION[p.estadoVerificacion]}>{ETIQUETA_VERIFICACION[p.estadoVerificacion]}</Badge>
                </TableCell>
                <TableCell className="pr-6">
                  <Badge variant={p.estado === "registrado" ? "default" : "destructive"}>{p.estado === "registrado" ? "Registrado" : "Anulado"}</Badge>
                </TableCell>
              </TableRow>)}
            </TableBody>
          </Table>
        </div>
        <PiePaginacion
          total={pagos.data.total}
          pagina={pagina}
          porPagina={porPagina}
          nombre="pagos"
          onPagina={setPagina}
          onPorPagina={setPorPagina}
        />
      </CardContent>
    </Card>}
  </EstadoModulo>
}

export default function ConexionPage() {
  const { codigo = "" } = useParams()
  return <ConexionContenido key={codigo} codigo={codigo} />
}

function ConexionContenido({ codigo }: { codigo: string }) {
  const auth = useAuth()
  const catalogos = useCatalogos()
  const [params, setParams] = useSearchParams()
  const detalle = useConexionPorCodigo(codigo)
  const conexion = detalle.data
  const abonado = useOperacion("abonados.ver", conexion ? `/abonados/${conexion.abonadoId}` : null, abonadoSchema)
  const tarifa = useOperacion("catalogos.ver", conexion ? `/conexiones-tarifa/${conexion.conexionId}` : null, conexionTarifaDetalleSchema)
  const [drawer, setDrawer] = React.useState<AccionConexion | "editar" | "pago" | null>(null)
  const [abierto, setAbierto] = React.useState(false)
  const [clave, setClave] = React.useState(0)
  const [resultado, setResultado] = React.useState<ReconexionApi | null>(null)
  const [reciboId, setReciboId] = React.useState<number | null>(null)
  const [reciboAbierto, setReciboAbierto] = React.useState(false)
  const pestana = PESTANAS.some(([value]) => value === params.get("tab")) ? params.get("tab")! : "datos"
  function cambiarPestana(tab: string) {
    setParams(prev => { const next = new URLSearchParams(prev); next.set("tab", tab); return next }, { replace: true })
  }
  function abrir(value: AccionConexion | "editar" | "pago") { setResultado(null); setDrawer(value); setAbierto(true); setClave(k => k + 1) }
  function verRecibo(id: number) { setReciboId(id); setReciboAbierto(true); setClave(k => k + 1) }
  const back = `/abonados?tab=conexiones&junta=${auth.juntaId}`
  return (
    <div className="flex flex-col gap-6 px-4 lg:px-6">
      <EstadoModulo
        origen={detalle.origen}
        error={detalle.error}
        nombre="la conexión"
        onReintentar={detalle.reload}
      >
        {conexion && <>
          <header className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <Button variant="ghost" size="icon" asChild>
                <Link to={back}>
                  <ArrowLeftIcon />
                  <span className="sr-only">Volver a conexiones</span>
                </Link>
              </Button>
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="text-2xl font-semibold">Conexión {conexion.codigo}</h1>
                  <Badge variant={VARIANTE_ESTADO_CONEXION[conexion.estado]}>{ESTADO_CONEXION[conexion.estado]}</Badge>
                </div>
                <p className="text-sm text-muted-foreground">{abonado.data?.nombreCompleto ?? `Abonado #${conexion.abonadoId}`} · {conexion.direccion} · {catalogos.sectores.find(s => Number(s.id) === conexion.sectorId)?.nombre ?? `Sector #${conexion.sectorId}`}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {conexion.estado === "solicitada" && auth.can("conexiones.estado") && <Button variant="outline" onClick={() => abrir("activar")}>Activar</Button>}
              {conexion.estado === "activa" && auth.can("cobros.suspender") && <Button variant="outline" onClick={() => abrir("suspension")}>Suspender</Button>}
              {conexion.estado === "suspendida" && auth.can("cobros.suspender") && <Button variant="outline" onClick={() => abrir("reconexion")}>Reconectar</Button>}
              {conexion.estado !== "cancelada" && auth.can("conexiones.estado") && <Button variant="outline" onClick={() => abrir("cancelar")}>Cancelar conexión</Button>}
              {auth.can("cobros.editar") && (conexion.estado !== "cancelada" || conexion.saldoPendiente !== "0.00") && <Button onClick={() => abrir("pago")}>
                <PlusIcon /> Registrar pago</Button>}
            </div>
          </header>
          {resultado && <Card role="alert">
            <CardHeader>
              <CardTitle>{resultado.reconectada ? "Conexión reconectada" : "Reconexión pendiente"}</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-2 sm:grid-cols-2">
                <div>
                  <dt>Mensualidades adeudadas</dt>
                  <dd>{resultado.mensualidadesAdeudadas}</dd>
                </div>
                <div>
                  <dt>Deuda de mensualidades</dt>
                  <dd>{lempiras(resultado.deudaMensualidades)}</dd>
                </div>
                <div>
                  <dt>Cargo de reconexión</dt>
                  <dd>{resultado.cargoReconexionId ?? "Sin cargo"}</dd>
                </div>
                <div>
                  <dt>Saldo de reconexión</dt>
                  <dd>{lempiras(resultado.saldoReconexion)}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>}
          <Tabs value={pestana} onValueChange={cambiarPestana} className="gap-6">
            <TabsList className="h-auto flex-wrap justify-start">{PESTANAS.map(([value, label]) => <TabsTrigger key={value} value={value}>{label}</TabsTrigger>)}</TabsList>
            <TabsContent value="datos" className="grid items-start gap-4 lg:grid-cols-[3fr_2fr]">
              <Card>
                <CardHeader>
                  <CardTitle>Datos de la conexión</CardTitle>
                  <CardDescription>Identificación, ubicación y servicio contratado.</CardDescription>
                  {conexion.estado !== "cancelada" && auth.can("conexiones.editar") && <CardAction>
                    <Button variant="outline" size="sm" onClick={() => abrir("editar")}>
                      <PencilIcon /> Editar</Button>
                  </CardAction>}
                </CardHeader>
                <CardContent className="flex flex-col gap-6">
                  <section aria-labelledby="sec-identificacion" className="flex flex-col gap-3">
                    <h3 id="sec-identificacion" className="text-sm font-semibold">Identificación</h3>
                    <dl className="grid gap-4 sm:grid-cols-3">
                      <div>
                        <dt className="text-sm text-muted-foreground">Código</dt>
                        <dd className="font-medium">{conexion.codigo}</dd>
                      </div>
                      <div>
                        <dt className="text-sm text-muted-foreground">Abonado</dt>
                        <dd className="font-medium">
                          <Button variant="link" className="h-auto p-0" asChild>
                            <Link to={`/abonados?tab=abonados&ver=${conexion.abonadoId}&junta=${auth.juntaId}`}>{abonado.data?.nombreCompleto ?? `Abonado #${conexion.abonadoId}`}</Link>
                          </Button>
                        </dd>
                      </div>
                      <div>
                        <dt className="text-sm text-muted-foreground">Fecha de alta</dt>
                        <dd className="font-medium">{conexion.fechaAlta ? fechaCorta(conexion.fechaAlta) : "—"}</dd>
                      </div>
                    </dl>
                  </section>
                  <Separator />
                  <section aria-labelledby="sec-ubicacion" className="flex flex-col gap-3">
                    <h3 id="sec-ubicacion" className="text-sm font-semibold">Ubicación</h3>
                    <dl className="grid gap-4 sm:grid-cols-3">
                      {[["Dirección", conexion.direccion], ["Calle", catalogos.calles.find(c => Number(c.id) === conexion.calleId)?.nombre ?? "—"], ["Sector", catalogos.sectores.find(s => Number(s.id) === conexion.sectorId)?.nombre ?? `Sector #${conexion.sectorId}`], ["Bloque", conexion.bloque ?? "—"], ["Número de casa", conexion.numeroCasa ?? "—"]].map(([k, v]) => <div key={k}>
                        <dt className="text-sm text-muted-foreground">{k}</dt>
                        <dd className="font-medium">{v}</dd>
                      </div>)}
                    </dl>
                  </section>
                  <Separator />
                  <section aria-labelledby="sec-servicio" className="flex flex-col gap-3">
                    <h3 id="sec-servicio" className="text-sm font-semibold">Servicio</h3>
                    <EstadoModulo
                      origen={tarifa.origen}
                      error={tarifa.error}
                      nombre="la tarifa aplicada"
                      onReintentar={tarifa.reload}
                    >
                      <dl className="grid gap-4 sm:grid-cols-3">
                        <div>
                          <dt className="text-sm text-muted-foreground">Tipo de tarifa</dt>
                          <dd className="font-medium">{tarifa.data?.tipoTarifaNombre ?? "Sin tarifa"}</dd>
                        </div>
                        <div>
                          <dt className="text-sm text-muted-foreground">Tarifa vigente</dt>
                          <dd className="font-medium">{tarifa.data?.montoVigente ? `${lempiras(tarifa.data.montoVigente)} / mes` : "—"}</dd>
                        </div>
                      </dl>
                    </EstadoModulo>
                    <dl className="grid gap-4 sm:grid-cols-3">
                      <div>
                        <dt className="text-sm text-muted-foreground">Cisterna</dt>
                        <dd className="font-medium">{conexion.tieneCisterna ? "Sí" : "No"}</dd>
                      </div>
                      <div>
                        <dt className="text-sm text-muted-foreground">Requisitos completos</dt>
                        <dd className="font-medium">{conexion.requisitosCompletos ? "Sí" : "No"}</dd>
                      </div>
                    </dl>
                  </section>
                  <Separator />
                  <section aria-labelledby="sec-observaciones" className="flex flex-col gap-3">
                    <h3 id="sec-observaciones" className="text-sm font-semibold">Observaciones</h3>
                    <p className="rounded-md bg-muted p-4 text-sm">{conexion.observaciones || "Sin observaciones."}</p>
                  </section>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Resumen de cuenta</CardTitle>
                  <CardAction>
                    <Badge variant={conexion.saldoPendiente !== "0.00" ? "destructive" : "default"}>{conexion.saldoPendiente !== "0.00" ? "Con saldo pendiente" : "Al día"}</Badge>
                  </CardAction>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1">
                    <p className="text-sm text-muted-foreground">Saldo pendiente</p>
                    <p className="text-4xl font-bold tabular-nums">{lempiras(conexion.saldoPendiente)}</p>
                  </div>
                  <Separator />
                  <dl className="flex flex-col gap-3 text-sm">
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted-foreground">Meses adeudados</dt>
                      <dd className="font-semibold tabular-nums">{conexion.mesesAdeudados}</dd>
                    </div>
                  </dl>
                </CardContent>
                <CardFooter>
                  <Button variant="outline" className="w-full" onClick={() => cambiarPestana("cuenta")}>Ver estado de cuenta <ArrowRightIcon />
                  </Button>
                </CardFooter>
              </Card>
            </TabsContent>
            <TabsContent value="cuenta">
              <CuentaConexion conexion={conexion} />
            </TabsContent>
            <TabsContent value="pagos">
              <PagosConexion conexionId={conexion.conexionId} onVer={verRecibo} />
            </TabsContent>
            <TabsContent value="historial">
              <HistorialConexion key={conexion.conexionId} conexionId={conexion.conexionId} />
            </TabsContent>
            {PESTANAS.filter(([value]) => !["datos", "cuenta", "pagos", "historial"].includes(value)).map(([value]) => <TabsContent key={value} value={value}>
              <EstadoModulo
                origen="no-disponible"
                error={null}
                nombre="Esta sección"
                onReintentar={detalle.reload}
              >{null}</EstadoModulo>
            </TabsContent>)}
          </Tabs>
          {drawer === "editar" && <ConexionEditarDrawer key={clave} open={abierto} onOpenChange={setAbierto} conexion={conexion} />}
          {drawer && drawer !== "editar" && drawer !== "pago" && <CambiarEstadoDrawer
            key={clave}
            open={abierto}
            onOpenChange={setAbierto}
            conexion={conexion}
            accion={drawer}
            onResultado={setResultado}
          />}
          {drawer === "pago" && <PagoDrawer
            key={clave}
            open={abierto}
            onOpenChange={setAbierto}
            conexion={conexion}
            onRegistrado={id => { setAbierto(false); setResultado(null); verRecibo(id) }}
          />}
          {reciboId !== null && <ReciboDrawer
            key={`recibo-${clave}`}
            pagoId={reciboId}
            open={reciboAbierto}
            onOpenChange={setReciboAbierto}
          />}
        </>}
      </EstadoModulo>
    </div>
  )
}
