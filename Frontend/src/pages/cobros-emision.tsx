import * as React from "react"
import { CalendarPlusIcon, CircleAlertIcon, FilesIcon, ReceiptTextIcon, SearchIcon, SearchXIcon, ZapIcon } from "lucide-react"

import { Indicador, PiePaginacion } from "@/components/cobros/bloques"
import { AnticiposDrawer, ConfirmarEmisionDrawer } from "@/components/cobros/emision-drawers"
import { useAuth } from "@/components/auth-provider"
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
import { previaRespuestaSchema } from "@/lib/modulos/contratos"
import { lempiras, periodoCorto, periodosCercanos } from "@/lib/modulos/formato"
import { hoyLocal } from "@/lib/operaciones-api"

const ETIQUETA_VALIDACION = { lista: "Lista para emitir", ya_emitida: "Ya emitida", sin_tarifa: "Sin tarifa" } as const
const VARIANTE_VALIDACION = { lista: "default", ya_emitida: "secondary", sin_tarifa: "destructive" } as const

export default function CobrosEmisionPage() {
  const auth = useAuth()
  const [hoy] = React.useState(hoyLocal)
  const periodos = React.useMemo(() => periodosCercanos(hoy), [hoy])
  const [periodo, setPeriodo] = React.useState(`${hoy.slice(0, 7)}-01`)
  const [busqueda, setBusqueda] = React.useState("")
  const [validacion, setValidacion] = React.useState("todas")
  const [porPagina, setPorPagina] = React.useState(8)
  const [pagina, setPagina] = React.useState(0)
  const [confirmando, setConfirmando] = React.useState(false)
  const [anticipos, setAnticipos] = React.useState<{ clave: number; abierto: boolean }>({ clave: 0, abierto: false })
  const texto = useDebounced(busqueda.trim(), 300)

  const previa = useModuloJunta({
    permiso: "cobros.ver",
    sub: "/mensualidades/previa",
    consulta: { periodo, q: texto || undefined, validacion: validacion === "todas" ? undefined : validacion, limit: porPagina, offset: pagina * porPagina },
    schema: previaRespuestaSchema,
  })
  const datos = previa.data
  const puedeEmitir = auth.can("cobros.editar")

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 lg:px-6">
      <div className="space-y-1 pt-1">
        <h1 className="text-2xl font-semibold tracking-tight">Emisión masiva</h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          Genera la mensualidad de un período para todas las conexiones activas. Antes de emitir se muestra qué se generará y qué se omite.
        </p>
      </div>

      {/* Banda de filtrado con rayado, igual que en Administración. El período queda visible aunque la consulta falle. */}
      <BandaFiltros etiqueta="Filtros del padrón de emisión">
        <label htmlFor="periodo-emision" className="text-xs text-muted-foreground">Período a emitir</label>
        <Select value={periodo} onValueChange={(v) => { setPeriodo(v); setPagina(0) }}>
          <SelectTrigger id="periodo-emision" className="w-44 bg-background"><SelectValue /></SelectTrigger>
          <SelectContent>{periodos.map((p) => <SelectItem key={p} value={p}>{periodoCorto(p)}</SelectItem>)}</SelectContent>
        </Select>
        <InputGroup className="min-w-48 flex-1 bg-background sm:max-w-xs">
          <InputGroupAddon><SearchIcon aria-hidden="true" /></InputGroupAddon>
          <InputGroupInput aria-label="Buscar en el padrón" placeholder="Buscar por código o abonado…" value={busqueda} onChange={(e) => { setBusqueda(e.target.value); setPagina(0) }} />
        </InputGroup>
        <label htmlFor="validacion-emision" className="text-xs text-muted-foreground">Validación</label>
        <Select value={validacion} onValueChange={(v) => { setValidacion(v); setPagina(0) }}>
          <SelectTrigger id="validacion-emision" className="w-44 bg-background"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todas</SelectItem>
            {Object.entries(ETIQUETA_VALIDACION).map(([valor, etiqueta]) => <SelectItem key={valor} value={valor}>{etiqueta}</SelectItem>)}
          </SelectContent>
        </Select>
        {puedeEmitir && (
          <Button variant="outline" className="ml-auto bg-background" onClick={() => setAnticipos((a) => ({ clave: a.clave + 1, abierto: true }))}>
            <CalendarPlusIcon /> Cargos anticipados
          </Button>
        )}
      </BandaFiltros>

      <EstadoModulo origen={previa.origen} error={previa.error} nombre="la emisión de mensualidades" onReintentar={previa.reload}>
        {datos && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Indicador titulo="Conexiones activas" valor={String(datos.resumen.conexionesActivas)} detalle="Reciben mensualidad" icono={FilesIcon} />
              <Indicador titulo="Por emitir" valor={String(datos.resumen.porCrear)} detalle={`Estimado ${lempiras(datos.resumen.montoEstimado)}`} icono={ReceiptTextIcon} />
              <Indicador titulo="Ya emitidas" valor={String(datos.resumen.yaExistentes)} detalle="Se omiten: no se duplican" icono={ZapIcon} />
              <Indicador titulo="Sin tarifa" valor={String(datos.resumen.sinTarifa)} alerta={datos.resumen.sinTarifa > 0} detalle="No se pueden emitir hasta tener tarifa" icono={CircleAlertIcon} />
            </div>

            <div className="overflow-hidden rounded-xl border bg-card" aria-busy={previa.actualizando}>
              <div className="flex items-center gap-2 border-b px-4 py-3 text-sm font-medium">
                Padrón de {periodoCorto(datos.resumen.periodo)} <span className="rounded-md bg-muted px-1.5 text-xs tabular-nums text-muted-foreground">{datos.total}</span>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Conexión</TableHead>
                    <TableHead>Abonado</TableHead>
                    <TableHead>Ubicación</TableHead>
                    <TableHead>Tarifa</TableHead>
                    <TableHead className="text-right">Monto a emitir</TableHead>
                    <TableHead>Validación previa</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {/* El vacío va dentro de la tabla: la pantalla siempre muestra la tabla, también sin conexiones. */}
                  {datos.items.length === 0 && (
                    <TableRow className="hover:bg-transparent">
                      <TableCell colSpan={6} className="p-0 whitespace-normal">
                        <EstadoVacio icono={SearchXIcon} titulo="Ninguna conexión coincide" descripcion="Probá con otra búsqueda, otra validación u otro período." />
                      </TableCell>
                    </TableRow>
                  )}
                  {datos.items.map((f) => (
                    <TableRow key={f.conexionId}>
                      <TableCell className="font-mono text-sm">{f.codigo}</TableCell>
                      <TableCell className="font-medium">{f.abonado}</TableCell>
                      <TableCell>{f.ubicacion}</TableCell>
                      <TableCell>{f.tarifa ? <Badge variant="outline">{f.tarifa}</Badge> : "—"}</TableCell>
                      <TableCell className="text-right tabular-nums">{f.monto ? lempiras(f.monto) : "—"}</TableCell>
                      <TableCell><Badge variant={VARIANTE_VALIDACION[f.validacion]}>{ETIQUETA_VALIDACION[f.validacion]}</Badge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <PiePaginacion total={datos.total} pagina={pagina} porPagina={porPagina} nombre="conexiones" onPagina={setPagina} onPorPagina={setPorPagina} />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
              <p className="text-sm text-muted-foreground">
                {datos.resumen.porCrear > 0
                  ? `Se generarán ${datos.resumen.porCrear} mensualidades de ${periodoCorto(datos.resumen.periodo)} por ${lempiras(datos.resumen.montoEstimado)}.`
                  : `No hay mensualidades pendientes de emitir para ${periodoCorto(datos.resumen.periodo)}.`}
              </p>
              <Button disabled={!puedeEmitir || datos.resumen.porCrear === 0} onClick={() => setConfirmando(true)}>
                <ZapIcon /> Generar mensualidades ({datos.resumen.porCrear})
              </Button>
            </div>
            {!puedeEmitir && <p className="text-sm text-muted-foreground">Tu cuenta puede consultar la emisión, pero no generarla.</p>}

            <ConfirmarEmisionDrawer open={confirmando} onOpenChange={setConfirmando} resumen={datos.resumen} />
          </>
        )}
      </EstadoModulo>

      <AnticiposDrawer key={anticipos.clave} open={anticipos.abierto} onOpenChange={(abierto) => setAnticipos((a) => ({ ...a, abierto }))} />
    </div>
  )
}
