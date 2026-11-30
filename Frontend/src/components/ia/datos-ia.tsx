import { CalendarIcon, CircleAlertIcon, CircleCheckIcon, DatabaseIcon, UsersIcon, WalletIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import type { CapacidadUsadaIa } from "@/lib/modulos/contratos-ia"
import { lempiras } from "@/lib/modulos/dinero"
import { fechaCorta } from "@/lib/modulos/formato"

/**
 * Datos verificables de una respuesta del asistente: salen tal cual de la función del backend (PostgreSQL), no del texto
 * del modelo. Compone Card, Badge y Progress de shadcn; cada cifra va con su nombre (nunca solo color).
 */

const METODOS: Record<string, string> = { efectivo: "Efectivo", transferencia: "Transferencia", deposito: "Depósito", cheque: "Cheque" }
const PERIODOS: Record<string, string> = {
  hoy: "Hoy", ayer: "Ayer", esta_semana: "Esta semana", semana_pasada: "Semana pasada", este_mes: "Este mes",
  mes_anterior: "Mes anterior", este_anio: "Este año", anio_anterior: "Año anterior", rango: "Rango de fechas",
}
const pct = (v: string | null) => (v === null ? "—" : `${v} %`)

/** `compacto`: valores largos (fechas, períodos) en letra menor y sin recortar. */
function Cifra({ titulo, valor, detalle, tono, compacto }: { titulo: string; valor: string; detalle?: string; tono?: "alerta" | "bien"; compacto?: boolean }) {
  return (
    <div role="group" aria-label={titulo} className="min-w-0 rounded-lg border bg-background/60 p-3">
      <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{titulo}</p>
      <p className={`mt-1 leading-tight font-semibold tabular-nums ${compacto ? "text-base whitespace-nowrap sm:text-lg" : "text-xl break-words sm:text-2xl"} ${tono === "alerta" ? "text-destructive" : ""}`}>{valor}</p>
      {detalle && <p className="mt-0.5 text-xs text-muted-foreground">{detalle}</p>}
    </div>
  )
}

function Distribucion({ etiqueta, a, b }: { etiqueta: string; a: { nombre: string; n: number; pct: string | null }; b: { nombre: string; n: number; pct: string | null } }) {
  const valor = a.pct === null ? 0 : Number(a.pct)
  return (
    <div className="space-y-1.5">
      <Progress value={valor} aria-label={`${etiqueta}: ${a.nombre} ${pct(a.pct)}`} />
      <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
        <span><span className="font-medium text-foreground">{a.nombre}</span> {a.n} ({pct(a.pct)})</span>
        <span><span className="font-medium text-foreground">{b.nombre}</span> {b.n} ({pct(b.pct)})</span>
      </div>
    </div>
  )
}

function Encabezado({ icono: Icono, titulo, codigo, version, corte }: { icono: typeof UsersIcon; titulo: string; codigo: string; version: string; corte: string }) {
  return (
    <CardHeader className="gap-1">
      <CardTitle className="flex flex-wrap items-center gap-2 text-sm"><Icono className="size-4 text-primary" aria-hidden="true" />{titulo}
        <Badge variant="outline" className="font-mono text-[10px]">{codigo} · v{version}</Badge></CardTitle>
      <CardDescription className="flex items-center gap-1 text-xs"><DatabaseIcon className="size-3" aria-hidden="true" />Datos de la base al {fechaCorta(corte)}</CardDescription>
    </CardHeader>
  )
}

export function DatosIa({ capacidad }: { capacidad: CapacidadUsadaIa }) {
  if (capacidad.funcion === "obtener_resumen_abonados") {
    const d = capacidad.datos
    return (
      <Card className="gap-3 py-4">
        <Encabezado icono={UsersIcon} titulo="Resumen de abonados" codigo={capacidad.codigo} version={capacidad.version} corte={d.fechaCorte} />
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Cifra titulo="Total de abonados" valor={String(d.totalAbonados)} />
            <Cifra titulo="Activos" valor={String(d.activos)} />
            <Cifra titulo="Inactivos" valor={String(d.inactivos)} />
            <Cifra titulo="Porcentaje de actividad" valor={pct(d.porcentajeActivos)} />
          </div>
          {d.totalAbonados > 0 && <Distribucion etiqueta="Distribución de abonados" a={{ nombre: "Activos", n: d.activos, pct: d.porcentajeActivos }} b={{ nombre: "Inactivos", n: d.inactivos, pct: d.porcentajeInactivos }} />}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-muted-foreground">Conexiones registradas: <span className="font-medium text-foreground tabular-nums">{d.conexiones.total}</span></span>
            <Badge variant="secondary">Activas {d.conexiones.activas}</Badge>
            <Badge variant="secondary">Suspendidas {d.conexiones.suspendidas}</Badge>
            <Badge variant="secondary">Solicitadas {d.conexiones.solicitadas}</Badge>
            <Badge variant="secondary">Canceladas {d.conexiones.canceladas}</Badge>
          </div>
        </CardContent>
      </Card>
    )
  }
  if (capacidad.funcion === "obtener_estado_cuentas") {
    const d = capacidad.datos
    return (
      <Card className="gap-3 py-4">
        <Encabezado icono={CircleCheckIcon} titulo="Estado de cuentas" codigo={capacidad.codigo} version={capacidad.version} corte={d.fechaCorte} />
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Cifra titulo="Cuentas al día" valor={String(d.alDia)} detalle={pct(d.porcentajeAlDia)} />
            <Cifra titulo="Cuentas en mora" valor={String(d.enMora)} detalle={pct(d.porcentajeMora)} tono={d.enMora > 0 ? "alerta" : undefined} />
            <Cifra titulo="Población evaluada" valor={String(d.poblacionEvaluada)} detalle="Conexiones activas o suspendidas" />
            <Cifra titulo="Fecha de corte" valor={fechaCorta(d.fechaCorte)} compacto />
          </div>
          {d.poblacionEvaluada > 0 && <Distribucion etiqueta="Estado de las cuentas" a={{ nombre: "Al día", n: d.alDia, pct: d.porcentajeAlDia }} b={{ nombre: "En mora", n: d.enMora, pct: d.porcentajeMora }} />}
          <div className="flex flex-wrap gap-1.5 text-xs">
            <Badge variant="outline">Deuda en mensualidades {lempiras(d.deudaMensualidades)}</Badge>
            {d.debenSuspenderse > 0 && <Badge variant="destructive"><CircleAlertIcon aria-hidden="true" />Deben suspenderse {d.debenSuspenderse}</Badge>}
          </div>
        </CardContent>
      </Card>
    )
  }
  const d = capacidad.datos
  return (
    <Card className="gap-3 py-4">
      <Encabezado icono={WalletIcon} titulo="Recaudación por período" codigo={capacidad.codigo} version={capacidad.version} corte={d.fechaCorte} />
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Cifra titulo="Total recaudado" valor={lempiras(d.totalRecaudado)} />
          <Cifra titulo="Período consultado" valor={PERIODOS[d.periodo] ?? d.periodo} compacto />
          <Cifra titulo="Pagos válidos" valor={String(d.pagosValidos)} />
          <Cifra titulo="Fecha inicial" valor={fechaCorta(d.desde)} detalle={`Fecha final ${fechaCorta(d.hasta)}`} compacto />
        </div>
        <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <CalendarIcon className="size-3" aria-hidden="true" />Del <span className="font-medium text-foreground">{fechaCorta(d.desde)}</span> al <span className="font-medium text-foreground">{fechaCorta(d.hasta)}</span>, ambos incluidos
        </p>
        {d.porMetodo.length > 0 && (
          <ul aria-label="Recaudación por método de pago" className="flex flex-wrap gap-1.5">
            {d.porMetodo.map((m) => <li key={m.metodo}><Badge variant="secondary">{METODOS[m.metodo] ?? m.metodo}: {lempiras(m.total)} ({m.pagos})</Badge></li>)}
          </ul>
        )}
        <p className="text-xs text-muted-foreground">Solo pagos registrados, no anulados y no rechazados en la verificación.
          {d.pendientesVerificacion > 0 && ` Incluye ${d.pendientesVerificacion} pago(s) pendiente(s) de verificar.`}</p>
      </CardContent>
    </Card>
  )
}
