import * as React from "react"
import { CheckIcon, CircleCheckIcon, EyeIcon, HandCoinsIcon, SearchIcon, SearchXIcon } from "lucide-react"
import { avisarExito } from "@/lib/avisar"

import { CampoEstado } from "@/components/catalogo-drawers"
import { PiePaginacion } from "@/components/cobros/bloques"
import { BuscadorConexion } from "@/components/cobros/buscador-conexion"
import { ReciboDrawer } from "@/components/cobros/recibo-drawer"
import { EstadoModulo } from "@/components/modulo-estado"
import { EstadoVacio } from "@/components/estado-vacio"
import { BandaFiltros } from "@/components/tabla/banda-filtros"
import { useAuth } from "@/components/auth-provider"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useDebounced } from "@/hooks/use-debounced"
import { useModuloJunta } from "@/hooks/use-modulo"
import { useIntentoCobro } from "@/hooks/use-intento-cobro"
import {
  cargosRespuestaSchema, pagosRespuestaSchema, type Cargo, type ConexionCobro, type MetodoPago, type PagoDetalle,
} from "@/lib/modulos/contratos"
import {
  ETIQUETA_ESTADO_CONEXION, ETIQUETA_METODO, ETIQUETA_TIPO_CARGO, ETIQUETA_VERIFICACION, VARIANTE_ESTADO_CONEXION, VARIANTE_VERIFICACION,
} from "@/lib/modulos/etiquetas"
import { aCentavos, aDinero, centavosATexto, fechaCorta, lempiras, periodoCorto, sumarDinero } from "@/lib/modulos/formato"
import { hoyLocal } from "@/lib/operaciones-api"

const METODOS = Object.keys(ETIQUETA_METODO) as MetodoPago[]
/** Misma regla de la función de cobro: del cargo más viejo al más nuevo. */
const porAntiguedad = (a: Cargo, b: Cargo) => a.fechaVencimiento.localeCompare(b.fechaVencimiento) || a.cargoId - b.cargoId
const descripcionCargo = (c: Cargo) => (c.periodo ? `${ETIQUETA_TIPO_CARGO[c.tipo]} ${periodoCorto(c.periodo)}` : (c.descripcion ?? ETIQUETA_TIPO_CARGO[c.tipo]))

function FormularioCobro({ conexion, onRegistrado }: { conexion: ConexionCobro; onRegistrado: (pago: PagoDetalle) => void }) {
  const [hoy] = React.useState(hoyLocal)
  const intento = useIntentoCobro()
  const pendientes = useModuloJunta({
    permiso: "cobros.ver", sub: "/cargos",
    consulta: { conexionId: conexion.conexionId, estado: "pendiente,parcial", limit: 100 },
    schema: cargosRespuestaSchema,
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

  const orden = React.useMemo(() => [...(pendientes.data?.items ?? [])].sort(porAntiguedad), [pendientes.data])
  const saldoTotal = sumarDinero(orden.map((c) => c.saldo))
  const montoTexto = aDinero(monto)
  const montoCentavos = montoTexto ? aCentavos(montoTexto) : 0n
  const aplicacion = (() => {
    const lineas: { cargo: Cargo; aplica: bigint; completo: boolean }[] = []
    let resto = montoCentavos
    for (const cargo of orden) {
      if (resto <= 0) break
      const aplica = resto < aCentavos(cargo.saldo) ? resto : aCentavos(cargo.saldo)
      lineas.push({ cargo, aplica, completo: aplica === aCentavos(cargo.saldo) })
      resto -= aplica
    }
    return { lineas, excedente: resto }
  })()
  const efectivoRecibido = aDinero(recibido)
  const cambio = metodo === "efectivo" && efectivoRecibido && aCentavos(efectivoRecibido) >= montoCentavos ? aCentavos(efectivoRecibido) - montoCentavos : null
  const necesitaReferencia = metodo !== "efectivo" && !referencia.trim()
  const valido = pendientes.origen === "api" && !pendientes.actualizando && montoCentavos > 0 && !necesitaReferencia && fecha !== "" && fecha <= hoy && (aplicacion.excedente === 0n || anticipar)

  async function registrar(evento: React.FormEvent) {
    evento.preventDefault()
    if ((!valido && !intento.incierto) || enviando.current) return
    enviando.current = true
    setOcupado(true)
    setError(null)
    try {
      const pago = await intento.registrar({
            conexionId: conexion.conexionId, monto: montoTexto, metodo, fecha, anticipar,
            referenciaComprobante: referencia.trim() || undefined, descripcion: descripcion.trim() || undefined,
      })
      avisarExito(`Pago registrado: recibo ${pago.numeroRecibo}`)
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

        <div className="overflow-hidden rounded-xl border bg-card">
          <div className="border-b px-4 py-3">
            <p className="flex items-center gap-2 text-sm font-medium">
              Cargos pendientes <span className="rounded-md bg-muted px-1.5 text-xs tabular-nums text-muted-foreground">{orden.length}</span>
            </p>
            <p className="text-xs text-muted-foreground">El pago se aplica en este orden: del cargo más antiguo al más nuevo.</p>
          </div>
          <EstadoModulo origen={pendientes.origen} error={pendientes.error} nombre="los cargos pendientes" onReintentar={pendientes.reload}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Rubro</TableHead><TableHead>Vence</TableHead>
                  <TableHead className="text-right">Saldo</TableHead><TableHead className="text-right">Con este pago</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orden.length === 0 && (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={4} className="p-0 whitespace-normal">
                      <EstadoVacio icono={CircleCheckIcon} titulo="Sin cargos pendientes" descripcion="Esta conexión no tiene cargos pendientes." />
                    </TableCell>
                  </TableRow>
                )}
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
        </div>
      </div>

      <Card>
        <form onSubmit={registrar} aria-busy={ocupado}>
          <CardHeader>
            <CardTitle>Registrar pago</CardTitle>
            <CardDescription>Total a recibir: <span className="text-xl font-semibold text-foreground tabular-nums">{lempiras(montoTexto ?? "0.00")}</span></CardDescription>
          </CardHeader>
          <CardContent>
            <fieldset disabled={ocupado || intento.incierto} className="contents">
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
            {intento.incierto && <p role="status" className="text-sm text-muted-foreground">El resultado del cobro está pendiente de confirmar. Reintentá con los mismos datos para recuperar el recibo.</p>}
          </CardContent>
          <div className="px-6 pb-6">
            <Button type="submit" className="w-full" disabled={(!valido && !intento.incierto) || ocupado}>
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
    schema: pagosRespuestaSchema,
  })
  const datos = pagos.data
  return (
    <div className="flex flex-col gap-4">
      {/* Banda de filtrado con rayado, igual que en Administración. */}
      <BandaFiltros etiqueta="Filtros de recibos">
        <InputGroup className="min-w-48 flex-1 bg-background sm:max-w-xs">
          <InputGroupAddon><SearchIcon aria-hidden="true" /></InputGroupAddon>
          <InputGroupInput aria-label="Buscar recibo" placeholder="Recibo, conexión, abonado o referencia…" value={busqueda} onChange={(e) => { setBusqueda(e.target.value); setPagina(0) }} />
        </InputGroup>
        <label htmlFor="metodo-recibos" className="text-xs text-muted-foreground">Método</label>
        <Select value={metodo} onValueChange={(v) => { setMetodo(v); setPagina(0) }}>
          <SelectTrigger id="metodo-recibos" className="w-40 bg-background"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos</SelectItem>
            {METODOS.map((m) => <SelectItem key={m} value={m}>{ETIQUETA_METODO[m]}</SelectItem>)}
          </SelectContent>
        </Select>
        <label htmlFor="estado-recibos" className="text-xs text-muted-foreground">Estado</label>
        <Select value={estado} onValueChange={(v) => { setEstado(v); setPagina(0) }}>
          <SelectTrigger id="estado-recibos" className="w-40 bg-background"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos</SelectItem>
            <SelectItem value="registrado">Registrados</SelectItem>
            <SelectItem value="anulado">Anulados</SelectItem>
          </SelectContent>
        </Select>
      </BandaFiltros>
      <EstadoModulo origen={pagos.origen} error={pagos.error} nombre="los recibos" onReintentar={pagos.reload}>
        {datos && (
          <div className="overflow-hidden rounded-xl border bg-card" aria-busy={pagos.actualizando}>
            <div className="flex items-center gap-2 border-b px-4 py-3 text-sm font-medium">
              Recibos <span className="rounded-md bg-muted px-1.5 text-xs tabular-nums text-muted-foreground">{datos.total}</span>
            </div>
            <div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Recibo</TableHead><TableHead>Fecha</TableHead><TableHead>Conexión</TableHead><TableHead>Abonado</TableHead>
                    <TableHead>Método</TableHead><TableHead className="text-right">Total</TableHead><TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {datos.items.length === 0 && (
                    <TableRow className="hover:bg-transparent">
                      <TableCell colSpan={8} className="p-0 whitespace-normal">
                        <EstadoVacio icono={SearchXIcon} titulo="Ningún recibo coincide" descripcion="Probá con otra búsqueda o cambiá los filtros." />
                      </TableCell>
                    </TableRow>
                  )}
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
          </div>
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
    <div className="flex flex-1 flex-col gap-4 px-4 lg:px-6">
      <div className="space-y-1 pt-1">
        <h1 className="text-2xl font-semibold tracking-tight">Caja</h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          Recepción de pagos en ventanilla: el monto se aplica a los cargos pendientes del más antiguo al más nuevo y se emite el recibo.
        </p>
      </div>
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
