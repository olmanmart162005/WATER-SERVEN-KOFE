import * as React from "react"
import { CheckIcon, EyeIcon, HandCoinsIcon } from "lucide-react"
import { toast } from "sonner"

import { CampoEstado } from "@/components/catalogo-drawers"
import { Buscador, PiePaginacion } from "@/components/cobros/bloques"
import { BuscadorConexion } from "@/components/cobros/buscador-conexion"
import { ReciboDrawer } from "@/components/cobros/recibo-drawer"
import { DemoBadge } from "@/components/demo-badge"
import { EstadoModulo } from "@/components/modulo-estado"
import { useAuth } from "@/components/auth-provider"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useDebounced } from "@/hooks/use-debounced"
import { useAccionJunta, useModuloJunta } from "@/hooks/use-modulo"
import { api, jsonBody } from "@/lib/api"
import { almacenDemo, demoOps, fuenteCargos, fuentePagos } from "@/lib/demo/fuentes"
import {
  cargosRespuestaSchema, pagoDetalleSchema, pagosRespuestaSchema, type Cargo, type ConexionCobro, type MetodoPago, type PagoDetalle,
} from "@/lib/modulos/contratos"
import {
  ETIQUETA_ESTADO_CONEXION, ETIQUETA_METODO, ETIQUETA_TIPO_CARGO, ETIQUETA_VERIFICACION, VARIANTE_ESTADO_CONEXION, VARIANTE_VERIFICACION,
} from "@/lib/modulos/etiquetas"
import { avisarDemo } from "@/lib/modulos/fuente"
import { aCentavos, aDinero, centavosATexto, fechaCorta, lempiras, periodoCorto, sumarDinero } from "@/lib/modulos/formato"
import { hoyLocal } from "@/lib/operaciones-api"

const METODOS = Object.keys(ETIQUETA_METODO) as MetodoPago[]
/** Misma regla de la función de cobro: del cargo más viejo al más nuevo. */
const porAntiguedad = (a: Cargo, b: Cargo) => (a.periodo ?? a.fechaEmision).localeCompare(b.periodo ?? b.fechaEmision) || a.cargoId - b.cargoId
const descripcionCargo = (c: Cargo) => (c.periodo ? `${ETIQUETA_TIPO_CARGO[c.tipo]} ${periodoCorto(c.periodo)}` : (c.descripcion ?? ETIQUETA_TIPO_CARGO[c.tipo]))

function FormularioCobro({ conexion, onRegistrado }: { conexion: ConexionCobro; onRegistrado: (pago: PagoDetalle) => void }) {
  const [hoy] = React.useState(hoyLocal)
  const ejecutar = useAccionJunta(almacenDemo)
  const pendientes = useModuloJunta({
    permiso: "cobros.ver", sub: "/cargos",
    consulta: { conexionId: conexion.conexionId, estado: "pendiente,parcial", limit: 100 },
    schema: cargosRespuestaSchema, fuente: fuenteCargos,
  })
  const [monto, setMonto] = React.useState("")
  const [metodo, setMetodo] = React.useState<MetodoPago>("efectivo")
  const [recibido, setRecibido] = React.useState("")
  const [referencia, setReferencia] = React.useState("")
  const [fecha, setFecha] = React.useState(hoy)
  const [descripcion, setDescripcion] = React.useState("")
  const [anticipar, setAnticipar] = React.useState(false)
  const [ocupado, setOcupado] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const enviando = React.useRef(false)
  const [clave, setClave] = React.useState(() => crypto.randomUUID())

  const orden = React.useMemo(() => [...(pendientes.data?.items ?? [])].sort(porAntiguedad), [pendientes.data])
  const saldoTotal = sumarDinero(orden.map((c) => c.saldo))
  const montoTexto = aDinero(monto)
  const montoCentavos = montoTexto ? aCentavos(montoTexto) : 0
  const aplicacion = (() => {
    const lineas: { cargo: Cargo; aplica: number; completo: boolean }[] = []
    let resto = montoCentavos
    for (const cargo of orden) {
      if (resto <= 0) break
      const aplica = Math.min(resto, aCentavos(cargo.saldo))
      lineas.push({ cargo, aplica, completo: aplica === aCentavos(cargo.saldo) })
      resto -= aplica
    }
    return { lineas, excedente: resto }
  })()
  const efectivoRecibido = aDinero(recibido)
  const cambio = metodo === "efectivo" && efectivoRecibido && aCentavos(efectivoRecibido) >= montoCentavos ? aCentavos(efectivoRecibido) - montoCentavos : null
  const necesitaReferencia = metodo !== "efectivo" && !referencia.trim()
  const valido = montoCentavos > 0 && !necesitaReferencia && fecha !== "" && fecha <= hoy && (aplicacion.excedente === 0 || anticipar)

  async function registrar(evento: React.FormEvent) {
    evento.preventDefault()
    if (!valido || enviando.current) return
    enviando.current = true
    setOcupado(true)
    setError(null)
    try {
      const pago = await ejecutar({
        esDemo: pendientes.esDemo,
        real: async (base) => pagoDetalleSchema.parse(await api(`${base}/pagos`, {
          method: "POST", headers: { "Idempotency-Key": clave },
          body: jsonBody({
            conexionId: conexion.conexionId, monto: montoTexto, metodo, fecha, anticipar,
            referenciaComprobante: referencia.trim() || undefined, descripcion: descripcion.trim() || undefined,
          }),
        })),
        demo: (estado) => demoOps!.registrarPago(estado, {
          conexionId: conexion.conexionId, monto: montoTexto!, metodo, fecha, anticipar,
          referenciaComprobante: referencia, descripcion,
        }),
      })
      if (pendientes.esDemo) avisarDemo()
      else toast.success(`Pago registrado: recibo ${pago.numeroRecibo}`)
      setClave(crypto.randomUUID())
      setMonto(""); setRecibido(""); setReferencia(""); setDescripcion(""); setAnticipar(false)
      onRegistrado(pago)
    } catch (razon) {
      setError((razon as Error).message)
    } finally {
      enviando.current = false
      setOcupado(false)
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_24rem]">
      <div className="flex flex-col gap-4">
        {pendientes.esDemo && <div><DemoBadge /></div>}
        <Card>
          <CardHeader>
            <CardDescription>Conexión {conexion.codigo}</CardDescription>
            <CardTitle className="flex flex-wrap items-center gap-2">
              {conexion.abonadoNombre} <Badge variant={VARIANTE_ESTADO_CONEXION[conexion.estado]}>{ETIQUETA_ESTADO_CONEXION[conexion.estado]}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 text-sm sm:grid-cols-2">
            <p><span className="text-muted-foreground">Dirección: </span>{conexion.direccion}</p>
            <p><span className="text-muted-foreground">Tarifa: </span>{conexion.tarifa ?? "—"}{conexion.montoMensual && ` (${lempiras(conexion.montoMensual)} al mes)`}</p>
            <p><span className="text-muted-foreground">DNI: </span>{conexion.dni}</p>
            <p className={orden.length > 0 ? "font-medium text-destructive" : ""}>
              <span className="text-muted-foreground">Saldo pendiente: </span>{lempiras(centavosATexto(saldoTotal))} ({orden.length} cargos)
            </p>
          </CardContent>
        </Card>

        <Card className="py-0">
          <CardHeader className="pt-6">
            <CardTitle>Cargos pendientes</CardTitle>
            <CardDescription>El pago se aplica en este orden: del cargo más antiguo al más nuevo.</CardDescription>
          </CardHeader>
          <EstadoModulo origen={pendientes.origen} error={pendientes.error} nombre="los cargos pendientes" onReintentar={pendientes.reload}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Rubro</TableHead><TableHead>Vence</TableHead>
                  <TableHead className="text-right">Saldo</TableHead><TableHead className="text-right">Con este pago</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orden.length === 0 && <TableRow><TableCell colSpan={4} className="py-6 text-center text-muted-foreground">Esta conexión no tiene cargos pendientes.</TableCell></TableRow>}
                {orden.map((c) => {
                  const linea = aplicacion.lineas.find((l) => l.cargo.cargoId === c.cargoId)
                  return (
                    <TableRow key={c.cargoId}>
                      <TableCell className="font-medium">{descripcionCargo(c)}</TableCell>
                      <TableCell className={c.fechaVencimiento < hoy ? "text-destructive" : ""}>{fechaCorta(c.fechaVencimiento)}{c.fechaVencimiento < hoy && <span className="sr-only"> (vencido)</span>}</TableCell>
                      <TableCell className="text-right tabular-nums">{lempiras(c.saldo)}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {linea ? <span className={linea.completo ? "text-success" : "text-warning"}>{linea.completo ? "Cubre " : "Abona "}{lempiras(centavosATexto(linea.aplica))}</span> : "—"}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </EstadoModulo>
        </Card>
      </div>

      <Card>
        <form onSubmit={registrar} aria-busy={ocupado}>
          <CardHeader>
            <CardTitle>Registrar pago</CardTitle>
            <CardDescription>Total a recibir: <span className="text-xl font-semibold text-foreground tabular-nums">{lempiras(montoTexto ?? "0.00")}</span></CardDescription>
          </CardHeader>
          <CardContent>
            <fieldset disabled={ocupado} className="contents">
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="monto-pago">Monto</FieldLabel>
                  <div className="flex gap-2">
                    <Input id="monto-pago" inputMode="decimal" placeholder="0.00" value={monto} onChange={(e) => setMonto(e.target.value)} aria-invalid={monto !== "" && !montoTexto} />
                    <Button type="button" variant="outline" disabled={saldoTotal <= 0} onClick={() => setMonto(centavosATexto(saldoTotal))}>Pagar total</Button>
                  </div>
                  {monto !== "" && !montoTexto && <FieldDescription className="text-destructive">Escribí un importe válido, con hasta dos decimales.</FieldDescription>}
                  {aplicacion.excedente > 0 && <FieldDescription>Sobran {lempiras(centavosATexto(aplicacion.excedente))} frente a la deuda: marcá «Pagar mensualidades anticipadas» o reducí el monto.</FieldDescription>}
                </Field>
                <Field>
                  <FieldLabel id="etiqueta-metodo">Método de pago</FieldLabel>
                  <ToggleGroup type="single" variant="outline" aria-labelledby="etiqueta-metodo" value={metodo} onValueChange={(v) => { if (v) setMetodo(v as MetodoPago) }} className="flex-wrap">
                    {METODOS.map((m) => <ToggleGroupItem key={m} value={m}>{ETIQUETA_METODO[m]}</ToggleGroupItem>)}
                  </ToggleGroup>
                </Field>
                {metodo === "efectivo" ? (
                  <Field>
                    <FieldLabel htmlFor="efectivo-recibido">Efectivo recibido (opcional)</FieldLabel>
                    <Input id="efectivo-recibido" inputMode="decimal" placeholder="0.00" value={recibido} onChange={(e) => setRecibido(e.target.value)} />
                    {cambio !== null && <FieldDescription>Cambio a entregar: <strong>{lempiras(centavosATexto(cambio))}</strong></FieldDescription>}
                  </Field>
                ) : (
                  <Field>
                    <FieldLabel htmlFor="referencia-pago">Referencia del comprobante</FieldLabel>
                    <Input id="referencia-pago" maxLength={60} value={referencia} onChange={(e) => setReferencia(e.target.value)} aria-required="true" />
                    <FieldDescription>Número de depósito, transferencia o cheque. El pago queda pendiente de verificar.</FieldDescription>
                  </Field>
                )}
                <Field>
                  <FieldLabel htmlFor="fecha-pago">Fecha del pago</FieldLabel>
                  <Input id="fecha-pago" type="date" max={hoy} value={fecha} onChange={(e) => setFecha(e.target.value)} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="descripcion-pago">Nota interna (opcional)</FieldLabel>
                  <Textarea id="descripcion-pago" maxLength={200} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
                </Field>
                <CampoEstado id="pagar-anticipado" etiqueta="Pagar mensualidades anticipadas" checked={anticipar} onChange={setAnticipar} />
                {error && <p role="alert" className="text-destructive">{error}</p>}
              </FieldGroup>
            </fieldset>
          </CardContent>
          <div className="px-6 pb-6">
            <Button type="submit" className="w-full" disabled={!valido || ocupado}>
              <CheckIcon /> {ocupado ? "Registrando…" : `Registrar pago y emitir recibo (${lempiras(montoTexto ?? "0.00")})`}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}

function RecibosEmitidos({ onVer }: { onVer: (id: number) => void }) {
  const [busqueda, setBusqueda] = React.useState("")
  const [metodo, setMetodo] = React.useState("todos")
  const [estado, setEstado] = React.useState("todos")
  const [porPagina, setPorPagina] = React.useState(8)
  const [pagina, setPagina] = React.useState(0)
  const texto = useDebounced(busqueda.trim(), 300)
  const pagos = useModuloJunta({
    permiso: "cobros.ver", sub: "/pagos",
    consulta: {
      q: texto || undefined, metodo: metodo === "todos" ? undefined : metodo, estado: estado === "todos" ? undefined : estado,
      limit: porPagina, offset: pagina * porPagina,
    },
    schema: pagosRespuestaSchema, fuente: fuentePagos,
  })
  const datos = pagos.data
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2" role="search" aria-label="Filtros de recibos">
        <Buscador etiqueta="Buscar recibo" placeholder="Recibo, conexión, abonado o referencia…" valor={busqueda} onCambio={(v) => { setBusqueda(v); setPagina(0) }} />
        <Select value={metodo} onValueChange={(v) => { setMetodo(v); setPagina(0) }}>
          <SelectTrigger aria-label="Método de pago"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Método: todos</SelectItem>
            {METODOS.map((m) => <SelectItem key={m} value={m}>{ETIQUETA_METODO[m]}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={estado} onValueChange={(v) => { setEstado(v); setPagina(0) }}>
          <SelectTrigger aria-label="Estado del pago"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Estado: todos</SelectItem>
            <SelectItem value="registrado">Registrados</SelectItem>
            <SelectItem value="anulado">Anulados</SelectItem>
          </SelectContent>
        </Select>
        {pagos.esDemo && <DemoBadge />}
      </div>
      <EstadoModulo origen={pagos.origen} error={pagos.error} nombre="los recibos" onReintentar={pagos.reload}>
        {datos && (
          <Card className="py-0">
            <div aria-busy={pagos.actualizando}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Recibo</TableHead><TableHead>Fecha</TableHead><TableHead>Conexión</TableHead><TableHead>Abonado</TableHead>
                    <TableHead>Método</TableHead><TableHead className="text-right">Total</TableHead><TableHead>Estado</TableHead>
                    <TableHead className="text-right"><span className="sr-only">Acciones</span></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {datos.items.length === 0 && <TableRow><TableCell colSpan={8} className="py-8 text-center text-muted-foreground">Ningún recibo coincide con los filtros.</TableCell></TableRow>}
                  {datos.items.map((p) => (
                    <TableRow key={p.pagoId} className={p.estado === "anulado" ? "text-muted-foreground" : ""}>
                      <TableCell className="font-mono text-sm">{p.numeroRecibo}</TableCell>
                      <TableCell>{fechaCorta(p.fechaPago)}</TableCell>
                      <TableCell className="font-mono text-sm">{p.conexionCodigo}</TableCell>
                      <TableCell className="font-medium">{p.abonadoNombre}</TableCell>
                      <TableCell>{ETIQUETA_METODO[p.metodo]}</TableCell>
                      <TableCell className="text-right tabular-nums">{lempiras(p.total)}</TableCell>
                      <TableCell>
                        {p.estado === "anulado" ? <Badge variant="destructive">Anulado</Badge> : <Badge variant={VARIANTE_VERIFICACION[p.estadoVerificacion]}>{ETIQUETA_VERIFICACION[p.estadoVerificacion]}</Badge>}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" className="size-8" onClick={() => onVer(p.pagoId)}>
                          <EyeIcon /><span className="sr-only">Ver el recibo {p.numeroRecibo}</span>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <PiePaginacion total={datos.total} pagina={pagina} porPagina={porPagina} nombre="recibos" onPagina={setPagina} onPorPagina={setPorPagina} />
          </Card>
        )}
      </EstadoModulo>
    </div>
  )
}

export default function CobrosCajaPage() {
  const auth = useAuth()
  const [conexion, setConexion] = React.useState<ConexionCobro | null>(null)
  const [recibo, setRecibo] = React.useState<{ id: number; clave: number } | null>(null)
  const [abierto, setAbierto] = React.useState(false)
  const verRecibo = (id: number) => { setRecibo((r) => ({ id, clave: (r?.clave ?? 0) + 1 })); setAbierto(true) }
  const puedeCobrar = auth.can("cobros.editar")

  return (
    <div className="flex flex-col gap-4 px-4 lg:px-6">
      <p className="max-w-3xl text-muted-foreground">
        Recepción de pagos en ventanilla: el monto se aplica a los cargos pendientes del más antiguo al más nuevo y se emite el recibo.
      </p>
      <Tabs defaultValue="cobrar" className="gap-4">
        <TabsList>
          <TabsTrigger value="cobrar">Cobrar</TabsTrigger>
          <TabsTrigger value="recibos">Recibos emitidos</TabsTrigger>
        </TabsList>
        <TabsContent value="cobrar" className="flex flex-col gap-4">
          {!puedeCobrar ? (
            <p role="status" className="text-muted-foreground">Tu cuenta puede consultar los recibos, pero no registrar pagos.</p>
          ) : (
            <>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><HandCoinsIcon className="size-5" aria-hidden="true" /> Elegir la conexión</CardTitle>
                  <CardDescription>Buscá por código de conexión, nombre o DNI del abonado.</CardDescription>
                </CardHeader>
                <CardContent><BuscadorConexion elegida={conexion} onElegir={setConexion} /></CardContent>
              </Card>
              {conexion && <FormularioCobro key={conexion.conexionId} conexion={conexion} onRegistrado={(pago) => verRecibo(pago.pagoId)} />}
            </>
          )}
        </TabsContent>
        <TabsContent value="recibos"><RecibosEmitidos onVer={verRecibo} /></TabsContent>
      </Tabs>
      {recibo && <ReciboDrawer key={recibo.clave} pagoId={recibo.id} open={abierto} onOpenChange={setAbierto} />}
    </div>
  )
}
