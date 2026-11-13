import * as React from "react"
import { BanknoteIcon, ClipboardCheckIcon, EyeIcon, LandmarkIcon, ReceiptTextIcon } from "lucide-react"

import { Buscador, Indicador, PiePaginacion } from "@/components/cobros/bloques"
import { ReciboDrawer } from "@/components/cobros/recibo-drawer"
import { useAuth } from "@/components/auth-provider"
import { EstadoModulo } from "@/components/modulo-estado"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { api } from "@/lib/api"
import { pagosPorVerificarRespuestaSchema, type PagosPorVerificarRespuesta } from "@/lib/modulos/contratos"
import { moduloAusente, useRevisionModulos } from "@/lib/modulos/fuente"
import { ETIQUETA_METODO } from "@/lib/modulos/etiquetas"
import { centavosATexto, fechaCorta, lempiras, sumarDinero } from "@/lib/modulos/formato"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

type Pestana = "todos" | "deposito" | "transferencia"

/** El contrato solo pagina. Los filtros y los indicadores existentes abarcan todas las páginas. */
function usePagosPorVerificar() {
  const auth = useAuth()
  const revision = useRevisionModulos()
  const [version, setVersion] = React.useState(0)
  const puedeVer = auth.can("cobros.ver")
  const key = `${auth.identityKey}:${auth.juntaId}:${revision}:${version}:${puedeVer}`
  type Resultado = { key: string; origen: "api" | "error" | "no-disponible"; data: PagosPorVerificarRespuesta | null; error: string | null }
  const [resultado, setResultado] = React.useState<Resultado | null>(null)
  React.useEffect(() => {
    if (!auth.juntaId || !puedeVer) return
    const controller = new AbortController()
    async function cargar() {
      const items: PagosPorVerificarRespuesta["items"] = []
      let total = 0
      do {
        const pagina = pagosPorVerificarRespuestaSchema.parse(await api(`/juntas/${auth.juntaId}/pagos/por-verificar?limit=100&offset=${items.length}`, { signal: controller.signal }))
        if (controller.signal.aborted) return
        total = pagina.total
        items.push(...pagina.items)
        if (pagina.items.length === 0) break
      } while (items.length < total)
      setResultado({ key, origen: "api", data: { items, total }, error: null })
    }
    void cargar().catch((error: unknown) => {
      if (!controller.signal.aborted) setResultado({ key, origen: moduloAusente(error) ? "no-disponible" : "error", data: null, error: error instanceof Error ? error.message : "Error inesperado" })
    })
    return () => controller.abort()
  }, [auth.juntaId, puedeVer, key])
  const vigente = resultado?.key === key ? resultado : null
  return {
    origen: !auth.juntaId || !puedeVer ? "sin-acceso" as const : vigente?.origen ?? "cargando" as const,
    data: vigente?.data ?? null,
    error: vigente?.error ?? null,
    actualizando: false,
    reload: () => setVersion(v => v + 1),
  }
}

export default function CobrosVerificarPage() {
  const lista = usePagosPorVerificar()
  const [pestana, setPestana] = React.useState<Pestana>("todos")
  const [busqueda, setBusqueda] = React.useState("")
  const [porPagina, setPorPagina] = React.useState(8)
  const [pagina, setPagina] = React.useState(0)
  const [seleccion, setSeleccion] = React.useState<{ id: number; clave: number } | null>(null)
  const [abierto, setAbierto] = React.useState(false)

  const items = React.useMemo(() => lista.data?.items ?? [], [lista.data])
  const resumen = React.useMemo(() => {
    const total = (filas: typeof items) => lempiras(centavosATexto(sumarDinero(filas.map((p) => p.total))))
    const depositos = items.filter((p) => p.metodo === "deposito")
    const transferencias = items.filter((p) => p.metodo === "transferencia")
    return { total: total(items), depositos: total(depositos), nDepositos: depositos.length, transferencias: total(transferencias), nTransferencias: transferencias.length }
  }, [items])
  const filtradas = React.useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    return items
      .filter((p) => pestana === "todos" || p.metodo === pestana)
      .filter((p) => !q || `${p.numeroRecibo} ${p.conexion} ${p.referenciaComprobante ?? ""}`.toLowerCase().includes(q))
  }, [items, pestana, busqueda])
  const visibles = filtradas.slice(pagina * porPagina, (pagina + 1) * porPagina)
  const abrir = (id: number) => { setSeleccion((s) => ({ id, clave: (s?.clave ?? 0) + 1 })); setAbierto(true) }

  return (
    <div className="flex flex-col gap-4 px-4 lg:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="max-w-3xl text-muted-foreground">
          Depósitos y transferencias registrados que esperan comprobación antes de darse por cobrados.
        </p>
      </div>

      <EstadoModulo origen={lista.origen} error={lista.error} nombre="los pagos por verificar" onReintentar={lista.reload}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Indicador titulo="Total pendiente" valor={resumen.total} detalle={`${items.length} operaciones en espera`} icono={ClipboardCheckIcon} />
          <Indicador titulo="Depósitos" valor={resumen.depositos} detalle={`${resumen.nDepositos} pagos`} icono={LandmarkIcon} />
          <Indicador titulo="Transferencias" valor={resumen.transferencias} detalle={`${resumen.nTransferencias} pagos`} icono={BanknoteIcon} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2" role="search" aria-label="Filtros de pagos por verificar">
          <Tabs value={pestana} onValueChange={(v) => { setPestana(v as Pestana); setPagina(0) }}>
            <TabsList>
              <TabsTrigger value="todos">Todos <Badge variant="secondary">{items.length}</Badge></TabsTrigger>
              <TabsTrigger value="deposito">Depósitos <Badge variant="secondary">{resumen.nDepositos}</Badge></TabsTrigger>
              <TabsTrigger value="transferencia">Transferencias <Badge variant="secondary">{resumen.nTransferencias}</Badge></TabsTrigger>
            </TabsList>
          </Tabs>
          <Buscador etiqueta="Buscar pago" placeholder="Recibo, conexión o referencia…" valor={busqueda} onCambio={(v) => { setBusqueda(v); setPagina(0) }} />
        </div>

        <Card className="py-0">
          <div aria-busy={lista.actualizando}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Recibo</TableHead><TableHead>Fecha</TableHead><TableHead>Conexión</TableHead><TableHead>Método</TableHead>
                  <TableHead>Referencia</TableHead><TableHead className="text-right">Monto</TableHead><TableHead>Espera</TableHead>
                  <TableHead className="text-right"><span className="sr-only">Acciones</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibles.length === 0 && (
                  <TableRow><TableCell colSpan={8} className="py-8 text-center text-muted-foreground">
                    {items.length === 0 ? "No hay pagos pendientes de verificar." : "Ningún pago coincide con los filtros."}
                  </TableCell></TableRow>
                )}
                {visibles.map((p) => (
                  <TableRow key={p.pagoId}>
                    <TableCell className="font-mono text-sm">{p.numeroRecibo}</TableCell>
                    <TableCell>{fechaCorta(p.fechaPago)}</TableCell>
                    <TableCell className="font-mono text-sm">{p.conexion}</TableCell>
                    <TableCell><Badge variant="outline">{ETIQUETA_METODO[p.metodo]}</Badge></TableCell>
                    <TableCell className="font-mono text-sm">{p.referenciaComprobante ?? "—"}</TableCell>
                    <TableCell className="text-right tabular-nums">{lempiras(p.total)}</TableCell>
                    <TableCell><Badge variant={p.diasPendiente >= 3 ? "destructive" : "secondary"}>{p.diasPendiente === 0 ? "Hoy" : `${p.diasPendiente} d`}</Badge></TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" onClick={() => abrir(p.pagoId)}><EyeIcon /> Revisar<span className="sr-only"> el recibo {p.numeroRecibo}</span></Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <PiePaginacion total={filtradas.length} pagina={pagina} porPagina={porPagina} nombre="pagos" onPagina={setPagina} onPorPagina={setPorPagina} />
        </Card>
        <p className="flex items-center gap-2 text-sm text-muted-foreground"><ReceiptTextIcon className="size-4" aria-hidden="true" /> Aprobar deja el pago verificado; rechazarlo lo marca como rechazado. Cada decisión queda en la bitácora.</p>
      </EstadoModulo>

      {seleccion && <ReciboDrawer key={seleccion.clave} pagoId={seleccion.id} open={abierto} onOpenChange={setAbierto} />}
    </div>
  )
}
