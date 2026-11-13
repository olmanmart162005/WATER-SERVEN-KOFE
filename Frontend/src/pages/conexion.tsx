import * as React from "react"
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CircleAlertIcon,
  CircleCheckIcon,
  PencilIcon,
  PlusIcon,
  ReceiptIcon,
  RefreshCwIcon,
  UserIcon,
} from "lucide-react"
import { Link, useNavigate, useParams, useSearchParams } from "react-router"
import { hora12Texto } from "@/lib/hora-honduras"

import { CambiarEstadoDrawer, ConexionEditarDrawer, TalonarioDrawer } from "@/components/abonado-drawers"
import { useAbonados } from "@/components/abonados-provider"
import { useCatalogos } from "@/components/catalogos-provider"
import { PagoDrawer } from "@/components/pago-drawer"
import { GestionarReclamoDrawer, NuevoReclamoDrawer } from "@/components/reclamo-drawers"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { EstadoConexion, EstadoReclamo, TipoReclamo, TipoTalonario } from "@/lib/abonados"
import { fechaCorta, moneda } from "@/lib/catalogos"
import { JUNTAS_INICIALES } from "@/lib/juntas"
import { estadoCargo, type EstadoCargo, type MetodoPago } from "@/lib/cuenta"

const PESTANAS = [
  { valor: "datos", etiqueta: "Datos" },
  { valor: "cuenta", etiqueta: "Estado de cuenta" },
  { valor: "pagos", etiqueta: "Pagos" },
  { valor: "historial", etiqueta: "Historial de estados" },
  { valor: "asistencias", etiqueta: "Asistencias" },
  { valor: "reclamos", etiqueta: "Reclamos" },
  { valor: "talonarios", etiqueta: "Talonarios" },
] as const

type Pestana = (typeof PESTANAS)[number]["valor"]

const BADGE_CONEXION: Record<EstadoConexion, "default" | "destructive" | "outline" | "secondary"> = {
  Activa: "default",
  Suspendida: "destructive",
  "En trámite": "outline",
  Inactiva: "secondary",
}

const BADGE_CARGO: Record<EstadoCargo, "default" | "outline" | "secondary"> = {
  Pendiente: "outline",
  Parcial: "secondary",
  Pagado: "default",
}

const BADGE_METODO: Record<MetodoPago, "outline" | "secondary"> = {
  Cooperativa: "secondary",
  Efectivo: "outline",
  Transferencia: "outline",
}

type Drawer = "pago" | "editar" | "estado" | "reclamo-nuevo" | "reclamo" | "talonario" | null

const BADGE_TALONARIO: Record<TipoTalonario, "default" | "outline" | "secondary"> = {
  Entrega: "default",
  Pendiente: "outline",
  Reposición: "secondary",
}

const BADGE_TIPO_RECLAMO: Record<TipoReclamo, "destructive" | "outline" | "secondary"> = {
  Reclamo: "destructive",
  Solicitud: "secondary",
  Consulta: "outline",
}

const BADGE_ESTADO_RECLAMO: Record<EstadoReclamo, "default" | "outline" | "secondary"> = {
  Abierto: "outline",
  "En proceso": "secondary",
  Resuelto: "default",
  Cerrado: "outline",
}

// Usuario con sesión iniciada (mockup)
const USUARIO_ACTUAL = "m.reyes"

// Costo de reconexión de la junta activa (primer paso de parámetros)
const COSTO_RECONEXION = Number.parseFloat(JUNTAS_INICIALES[0].costoReconexion)

const fechaHora = (iso: string) => {
  const [fecha, hora = "00:00"] = iso.split("T")
  return `${fechaCorta(fecha)} ${hora12Texto(hora)}`
}

export default function ConexionPage() {
  const { codigo } = useParams()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const { sectores, calles, tipos, tarifas } = useCatalogos()
  const { abonados, conexiones, editarConexion, talonarios, cargos, historial, reclamos, asistencias, registrarTalonario, guardarReclamo, cuentaDe, registrarPago, cambiarEstado } =
    useAbonados()

  const [drawer, setDrawer] = React.useState<Drawer>(null)
  const [drawerAbierto, setDrawerAbierto] = React.useState(false)
  const [clave, setClave] = React.useState(0)
  const [reclamoId, setReclamoId] = React.useState<string | null>(null)
  const abrir = (d: Exclude<Drawer, null>, id: string | null = null) => {
    setReclamoId(id)
    setClave((k) => k + 1)
    setDrawer(d)
    setDrawerAbierto(true)
  }

  const conexion = conexiones.find((c) => c.codigo === codigo)
  const pestana = (PESTANAS.find((p) => p.valor === params.get("tab"))?.valor ??
    "datos") as Pestana

  if (!conexion) {
    return (
      <div className="flex flex-col items-start gap-4 px-4 lg:px-6">
        <p className="text-muted-foreground">No existe la conexión {codigo}.</p>
        <Button variant="outline" onClick={() => navigate("/abonados?tab=conexiones")}>
          <ArrowLeftIcon /> Volver a conexiones
        </Button>
      </div>
    )
  }

  const abonado = abonados.find((a) => a.id === conexion.abonadoId)
  const calle = calles.find((c) => c.id === conexion.calleId)
  const sector = sectores.find((s) => s.id === calle?.sectorId)
  const tipo = tipos.find((t) => t.id === conexion.tipoId)
  const tarifaVigente = tarifas.find((f) => f.tipoId === conexion.tipoId && f.hasta === null)
  const cuenta = cuentaDe(conexion.id)

  const cargosOrdenados = [...cuenta.cargos].sort((a, b) => b.emision.localeCompare(a.emision))
  const cambios = historial
    .filter((h) => h.conexionId === conexion.id)
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
  const reclamosConexion = reclamos
    .filter((r) => r.conexionId === conexion.id)
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
  const reclamoSeleccionado = reclamos.find((r) => r.id === reclamoId) ?? null
  const asistenciasConexion = asistencias
    .filter((a) => a.conexionId === conexion.id)
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
  const talonariosConexion = talonarios
    .filter((t) => t.conexionId === conexion.id)
    .sort((a, b) => b.anio - a.anio)
  const pagosOrdenados = [...cuenta.pagos].sort((a, b) => b.fecha.localeCompare(a.fecha))

  const cargosPendientes = cuenta.cargos.filter((c) => c.saldo > 0).length
  const pagosValidos = cuenta.pagos.filter((p) => p.estado === "Válido")
  const reclamosActivos = reclamosConexion.filter(
    (r) => r.estado === "Abierto" || r.estado === "En proceso"
  ).length
  const asistieron = asistenciasConexion.filter((a) => a.resultado === "Asistió").length
  const multas = asistenciasConexion.reduce((suma, a) => suma + (a.multa ?? 0), 0)

  const aniosTalonario = [
    ...new Set([new Date().getFullYear(), ...talonarios.map((t) => t.anio)]),
  ].sort((a, b) => b - a)

  const dato = (etiqueta: string, valor: React.ReactNode) => (
    <div className="flex flex-col gap-1">
      <dt className="text-sm text-muted-foreground">{etiqueta}</dt>
      <dd className="font-medium">{valor}</dd>
    </div>
  )

  /** Etiqueta de pestaña con un contador que llama la atención sobre lo pendiente */
  const conContador = (etiqueta: string, cantidad: number, variante: "destructive" | "secondary") => (
    <>
      {etiqueta}
      {cantidad > 0 && <Badge variant={variante}>{cantidad}</Badge>}
    </>
  )


  return (
    <div className="flex flex-col gap-6 px-4 lg:px-6">
      {/* Identificación de la conexión y acciones que afectan a toda la conexión */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <Button variant="ghost" size="icon" asChild>
            <Link to="/abonados?tab=conexiones">
              <ArrowLeftIcon />
              <span className="sr-only">Volver a conexiones</span>
            </Link>
          </Button>
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-semibold">Conexión {conexion.codigo}</h1>
              <Badge variant={BADGE_CONEXION[conexion.estado]}>{conexion.estado}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {abonado?.nombre} · {calle?.nombre} · {sector?.nombre ?? "Sin sector"} · Tarifa{" "}
              {tipo?.nombre ?? "—"}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => abrir("estado")}>
            <RefreshCwIcon /> Cambiar estado
          </Button>
          <Button onClick={() => abrir("pago")}>
            <PlusIcon /> Registrar pago
          </Button>
        </div>
      </header>

      <Tabs
        value={pestana}
        onValueChange={(v) => setParams({ tab: v }, { replace: true })}
        className="gap-6"
      >
        <TabsList className="h-auto flex-wrap justify-start">
          <TabsTrigger value="datos">Datos</TabsTrigger>
          <TabsTrigger value="cuenta">
            {conContador("Estado de cuenta", cargosPendientes, "destructive")}
          </TabsTrigger>
          <TabsTrigger value="pagos">Pagos</TabsTrigger>
          <TabsTrigger value="historial">Historial de estados</TabsTrigger>
          <TabsTrigger value="asistencias">Asistencias</TabsTrigger>
          <TabsTrigger value="reclamos">
            {conContador("Reclamos", reclamosActivos, "secondary")}
          </TabsTrigger>
          <TabsTrigger value="talonarios">Talonarios</TabsTrigger>
        </TabsList>

        {/* Datos: qué es la conexión (izquierda) y cómo va su cuenta (derecha) */}
        <TabsContent value="datos" className="grid items-start gap-4 lg:grid-cols-[3fr_2fr]">
          <Card>
            <CardHeader>
              <CardTitle>
                <h2>Datos de la conexión</h2>
              </CardTitle>
              <CardDescription>Identificación, ubicación y servicio contratado.</CardDescription>
              <CardAction>
                <Button variant="outline" size="sm" onClick={() => abrir("editar")}>
                  <PencilIcon /> Editar
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent className="flex flex-col gap-6">
              <section aria-labelledby="sec-identificacion" className="flex flex-col gap-3">
                <h3 id="sec-identificacion" className="text-sm font-semibold">
                  Identificación
                </h3>
                <dl className="grid gap-4 sm:grid-cols-3">
                  {dato("Código", conexion.codigo)}
                  {dato(
                    "Abonado",
                    abonado ? (
                      <Button variant="link" className="h-auto p-0" asChild>
                        <Link to={`/abonados?tab=abonados&ver=${abonado.id}`}>{abonado.nombre}</Link>
                      </Button>
                    ) : (
                      "—"
                    )
                  )}
                  {dato("Fecha de alta", fechaCorta(conexion.fechaAlta))}
                </dl>
              </section>

              <Separator />

              <section aria-labelledby="sec-ubicacion" className="flex flex-col gap-3">
                <h3 id="sec-ubicacion" className="text-sm font-semibold">
                  Ubicación
                </h3>
                <dl className="grid gap-4 sm:grid-cols-3">
                  {dato("Calle", calle?.nombre ?? "—")}
                  {dato("Sector", sector?.nombre ?? "Sin sector")}
                </dl>
              </section>

              <Separator />

              <section aria-labelledby="sec-servicio" className="flex flex-col gap-3">
                <h3 id="sec-servicio" className="text-sm font-semibold">
                  Servicio
                </h3>
                <dl className="grid gap-4 sm:grid-cols-3">
                  {dato("Tipo de tarifa", tipo?.nombre ?? "—")}
                  {dato(
                    "Tarifa vigente",
                    tarifaVigente ? `${moneda(tarifaVigente.monto)} / mes` : "—"
                  )}
                </dl>
              </section>

              <Separator />

              <section aria-labelledby="sec-observaciones" className="flex flex-col gap-3">
                <h3 id="sec-observaciones" className="text-sm font-semibold">
                  Observaciones
                </h3>
                <p className="rounded-md bg-muted p-4 text-sm">
                  {conexion.observaciones || "Sin observaciones."}
                </p>
              </section>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>
                <h2>Resumen de cuenta</h2>
              </CardTitle>
              <CardAction>
                <Badge variant={cuenta.saldo > 0 ? "destructive" : "default"}>
                  {cuenta.saldo > 0 ? "Con saldo pendiente" : "Al día"}
                </Badge>
              </CardAction>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <p className="text-sm text-muted-foreground">Saldo pendiente</p>
                <p
                  className={`text-4xl font-bold tabular-nums ${
                    cuenta.saldo > 0 ? "text-destructive" : ""
                  }`}
                >
                  {moneda(cuenta.saldo)}
                </p>
              </div>
              <Separator />
              <dl className="flex flex-col gap-3 text-sm">
                {[
                  ["Total cargado", moneda(cuenta.cargado)],
                  ["Total pagado", moneda(cuenta.pagado)],
                  ["Último pago", cuenta.ultimoPago ? fechaCorta(cuenta.ultimoPago) : "—"],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="font-semibold tabular-nums">{v}</dd>
                  </div>
                ))}
              </dl>
            </CardContent>
            <CardFooter>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => setParams({ tab: "cuenta" }, { replace: true })}
              >
                Ver estado de cuenta <ArrowRightIcon />
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>

        {/* Estado de cuenta: los totales arriba, el detalle de cargos debajo */}
        <TabsContent value="cuenta" className="flex flex-col gap-4">
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader>
                <CardDescription>Total cargado</CardDescription>
                <CardTitle className="text-2xl tabular-nums">{moneda(cuenta.cargado)}</CardTitle>
                <CardAction>
                  <ReceiptIcon className="size-5 text-muted-foreground" />
                </CardAction>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader>
                <CardDescription>Total pagado</CardDescription>
                <CardTitle className="text-2xl text-primary tabular-nums">
                  {moneda(cuenta.pagado)}
                </CardTitle>
                <CardAction>
                  <CircleCheckIcon className="size-5 text-primary" />
                </CardAction>
              </CardHeader>
            </Card>
            <Card className={cuenta.saldo > 0 ? "border-destructive" : undefined}>
              <CardHeader>
                <CardDescription>Saldo pendiente</CardDescription>
                <CardTitle
                  className={`text-2xl tabular-nums ${cuenta.saldo > 0 ? "text-destructive" : ""}`}
                >
                  {moneda(cuenta.saldo)}
                </CardTitle>
                <CardAction>
                  <CircleAlertIcon
                    className={`size-5 ${cuenta.saldo > 0 ? "text-destructive" : "text-muted-foreground"}`}
                  />
                </CardAction>
              </CardHeader>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>
                <h2>Cargos</h2>
              </CardTitle>
              <CardDescription>
                {cuenta.cargos.length} cargos · {cargosPendientes} con saldo pendiente
              </CardDescription>
            </CardHeader>
            <CardContent className="px-0">
              <Table>
                <TableCaption className="sr-only">Cargos de la conexión {conexion.codigo}</TableCaption>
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
                <TableBody>
                  {cargosOrdenados.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        className="py-12 text-center text-muted-foreground"
                      >
                        Esta conexión todavía no tiene cargos.
                      </TableCell>
                    </TableRow>
                  ) : (
                    cargosOrdenados.map((c) => {
                      const estado = estadoCargo(c)
                      return (
                        <TableRow key={c.id}>
                          <TableCell className="pl-6 font-medium">{c.concepto}</TableCell>
                          <TableCell>{fechaCorta(c.emision)}</TableCell>
                          <TableCell>{fechaCorta(c.vence)}</TableCell>
                          <TableCell className="text-right tabular-nums">
                            {moneda(c.monto)}
                          </TableCell>
                          <TableCell
                            className={`text-right tabular-nums ${
                              c.saldo > 0 ? "font-semibold" : "text-muted-foreground"
                            }`}
                          >
                            {moneda(c.saldo)}
                          </TableCell>
                          <TableCell className="pr-6">
                            <Badge variant={BADGE_CARGO[estado]}>{estado}</Badge>
                          </TableCell>
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Pagos */}
        <TabsContent value="pagos">
          <Card>
            <CardHeader>
              <CardTitle>
                <h2>Pagos</h2>
              </CardTitle>
              <CardDescription>
                {cuenta.pagos.length} pagos · {pagosValidos.length} válidos por{" "}
                {moneda(pagosValidos.reduce((suma, p) => suma + p.total, 0))}
              </CardDescription>
            </CardHeader>
            <CardContent className="px-0">
              <Table>
                <TableCaption className="sr-only">Pagos de la conexión {conexion.codigo}</TableCaption>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-6">Fecha</TableHead>
                    <TableHead>Referencia</TableHead>
                    <TableHead>Método</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead>Talonario</TableHead>
                    <TableHead className="pr-6">Estado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pagosOrdenados.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        className="py-12 text-center text-muted-foreground"
                      >
                        Esta conexión todavía no tiene pagos.
                      </TableCell>
                    </TableRow>
                  ) : (
                    pagosOrdenados.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell className="pl-6">{fechaCorta(p.fecha)}</TableCell>
                        <TableCell>{p.referencia || "—"}</TableCell>
                        <TableCell>
                          <Badge variant={BADGE_METODO[p.metodo]}>{p.metodo}</Badge>
                        </TableCell>
                        <TableCell
                          className={`text-right tabular-nums ${
                            p.estado === "Anulado" ? "text-muted-foreground line-through" : ""
                          }`}
                        >
                          {moneda(p.total)}
                        </TableCell>
                        <TableCell>{p.anio}</TableCell>
                        <TableCell className="pr-6">
                          <Badge variant={p.estado === "Válido" ? "default" : "destructive"}>
                            {p.estado}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Historial de estados: lo más reciente primero y marcado como actual */}
        <TabsContent value="historial" className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="font-semibold">Historial de estados</h2>
            <p className="text-sm text-muted-foreground">
              {cambios.length} cambios registrados, del más reciente al más antiguo.
            </p>
          </div>
          {cambios.length === 0 ? (
            <Card>
              <CardContent className="text-sm text-muted-foreground">
                Esta conexión todavía no tiene cambios de estado.
              </CardContent>
            </Card>
          ) : (
            <ol className="flex flex-col gap-3 border-l pl-4">
              {cambios.map((h, i) => (
                <li key={h.id}>
                  <Card className={i === 0 ? "border-primary py-4" : "py-4"}>
                    <CardContent className="flex flex-wrap items-center gap-x-8 gap-y-3">
                      <div className="flex min-w-40 flex-col gap-1">
                        <span className="font-semibold tabular-nums">{fechaHora(h.fecha)}</span>
                        <span className="flex items-center gap-1 text-sm text-muted-foreground">
                          <UserIcon className="size-3.5" /> {h.usuario}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={BADGE_CONEXION[h.de]}>{h.de}</Badge>
                        <ArrowRightIcon className="size-4 text-muted-foreground" />
                        <Badge variant={BADGE_CONEXION[h.a]}>{h.a}</Badge>
                        {i === 0 && <Badge variant="outline">Actual</Badge>}
                      </div>
                      <p className="text-sm">{h.motivo}</p>
                    </CardContent>
                  </Card>
                </li>
              ))}
            </ol>
          )}
        </TabsContent>

        {/* Asistencias */}
        <TabsContent value="asistencias">
          <Card>
            <CardHeader>
              <CardTitle>
                <h2>Asistencias a asambleas</h2>
              </CardTitle>
              <CardDescription>
                {asistieron} de {asistenciasConexion.length} asambleas · multas generadas:{" "}
                {moneda(multas)}
              </CardDescription>
            </CardHeader>
            <CardContent className="px-0">
              <Table>
                <TableCaption className="sr-only">
                  Asistencias de la conexión {conexion.codigo}
                </TableCaption>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-6">Asamblea</TableHead>
                    <TableHead>Resultado</TableHead>
                    <TableHead>Método</TableHead>
                    <TableHead>N.º de llegada</TableHead>
                    <TableHead className="pr-6">Asistente</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {asistenciasConexion.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="py-12 text-center text-muted-foreground"
                      >
                        Esta conexión todavía no tiene asistencias registradas.
                      </TableCell>
                    </TableRow>
                  ) : (
                    asistenciasConexion.map((a) => (
                      <TableRow key={a.id}>
                        <TableCell className="pl-6">{fechaCorta(a.fecha)}</TableCell>
                        <TableCell>
                          <Badge variant={a.resultado === "Asistió" ? "default" : "destructive"}>
                            {a.resultado}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {a.metodo ? (
                            <Badge variant={a.metodo === "QR" ? "secondary" : "outline"}>
                              {a.metodo}
                            </Badge>
                          ) : (
                            "—"
                          )}
                        </TableCell>
                        <TableCell>{a.llegada ?? "—"}</TableCell>
                        <TableCell className="pr-6">
                          {a.multa !== null ? `Multa generada: ${moneda(a.multa)}` : a.asistente}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Reclamos */}
        <TabsContent value="reclamos">
          <Card>
            <CardHeader>
              <CardTitle>
                <h2>Reclamos</h2>
              </CardTitle>
              <CardDescription>
                {reclamosConexion.length} registrados · {reclamosActivos} sin resolver
              </CardDescription>
              <CardAction>
                <Button size="sm" onClick={() => abrir("reclamo-nuevo")}>
                  <PlusIcon /> Nuevo reclamo
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent className="px-0">
              <Table>
                <TableCaption className="sr-only">
                  Reclamos de la conexión {conexion.codigo}
                </TableCaption>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-6">Fecha</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Descripción</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="pr-6">Respuesta</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reclamosConexion.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="py-12 text-center text-muted-foreground"
                      >
                        Esta conexión todavía no tiene reclamos.
                      </TableCell>
                    </TableRow>
                  ) : (
                    reclamosConexion.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className="pl-6">{fechaCorta(r.fecha)}</TableCell>
                        <TableCell>
                          <Badge variant={BADGE_TIPO_RECLAMO[r.tipo]}>{r.tipo}</Badge>
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="link"
                            className="h-auto p-0 text-foreground"
                            onClick={() => abrir("reclamo", r.id)}
                          >
                            {r.descripcion}
                          </Button>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={BADGE_ESTADO_RECLAMO[r.estado]}
                            className={r.estado === "Cerrado" ? "text-muted-foreground" : undefined}
                          >
                            {r.estado}
                          </Badge>
                        </TableCell>
                        <TableCell className="pr-6">
                          {r.respuesta ? (
                            <Button
                              variant="link"
                              className="h-auto p-0"
                              onClick={() => abrir("reclamo", r.id)}
                            >
                              Ver
                            </Button>
                          ) : (
                            "—"
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Talonarios */}
        <TabsContent value="talonarios">
          <Card>
            <CardHeader>
              <CardTitle>
                <h2>Talonarios</h2>
              </CardTitle>
              <CardDescription>
                {talonariosConexion.length} registros de entrega y reposición
              </CardDescription>
              <CardAction>
                <Button size="sm" onClick={() => abrir("talonario")}>
                  <PlusIcon /> Registrar entrega
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent className="px-0">
              <Table>
                <TableCaption className="sr-only">
                  Talonarios de la conexión {conexion.codigo}
                </TableCaption>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-6">Año</TableHead>
                    <TableHead>Entrega</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead className="pr-6">Observaciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {talonariosConexion.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={4}
                        className="py-12 text-center text-muted-foreground"
                      >
                        Esta conexión todavía no tiene talonarios.
                      </TableCell>
                    </TableRow>
                  ) : (
                    talonariosConexion.map((t) => (
                      <TableRow key={t.id}>
                        <TableCell className="pl-6">{t.anio}</TableCell>
                        <TableCell>{t.entrega ? fechaCorta(t.entrega) : "—"}</TableCell>
                        <TableCell>
                          <Badge variant={BADGE_TALONARIO[t.tipo]}>{t.tipo}</Badge>
                        </TableCell>
                        <TableCell className="pr-6">{t.observaciones || "—"}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {drawer && (
        <>
          <PagoDrawer
            key={`pago-${clave}`}
            open={drawerAbierto && drawer === "pago"}
            onOpenChange={setDrawerAbierto}
            conexiones={conexiones.map((c) => ({
              id: c.id,
              codigo: c.codigo,
              abonado: abonados.find((a) => a.id === c.abonadoId)?.nombre ?? "",
            }))}
            conexionInicialId={conexion.id}
            cargos={cargos}
            aniosTalonario={aniosTalonario}
            onGuardar={registrarPago}
          />
          <CambiarEstadoDrawer
            key={`estado-${clave}`}
            open={drawerAbierto && drawer === "estado"}
            onOpenChange={setDrawerAbierto}
            conexion={conexion}
            costoReconexion={Number.isFinite(COSTO_RECONEXION) ? COSTO_RECONEXION : 0}
            onGuardar={({ a, motivo, cargo }) =>
              cambiarEstado({
                conexionId: conexion.id,
                a,
                motivo,
                usuario: USUARIO_ACTUAL,
                cargo,
              })
            }
          />
          <NuevoReclamoDrawer
            key={`reclamo-nuevo-${clave}`}
            open={drawerAbierto && drawer === "reclamo-nuevo"}
            onOpenChange={setDrawerAbierto}
            conexiones={conexiones.map((c) => ({
              id: c.id,
              codigo: c.codigo,
              abonado: abonados.find((a) => a.id === c.abonadoId)?.nombre ?? "",
            }))}
            conexionInicialId={conexion.id}
            onGuardar={guardarReclamo}
          />
          {reclamoSeleccionado && (
            <GestionarReclamoDrawer
              key={`reclamo-${clave}`}
              open={drawerAbierto && drawer === "reclamo"}
              onOpenChange={setDrawerAbierto}
              reclamo={reclamoSeleccionado}
              onGuardar={guardarReclamo}
            />
          )}
          <TalonarioDrawer
            key={`talonario-${clave}`}
            open={drawerAbierto && drawer === "talonario"}
            onOpenChange={setDrawerAbierto}
            conexiones={conexiones}
            conexionInicialId={conexion.id}
            nombreAbonado={(c) => abonados.find((a) => a.id === c.abonadoId)?.nombre ?? ""}
            onGuardar={registrarTalonario}
          />
          <ConexionEditarDrawer
            key={`editar-${clave}`}
            open={drawerAbierto && drawer === "editar"}
            onOpenChange={setDrawerAbierto}
            conexion={conexion}
            calles={calles.filter((c) => c.activa || c.id === conexion.calleId)}
            tipos={tipos.filter((t) => t.activo || t.id === conexion.tipoId)}
            onGuardar={editarConexion}
          />
        </>
      )}
    </div>
  )
}
