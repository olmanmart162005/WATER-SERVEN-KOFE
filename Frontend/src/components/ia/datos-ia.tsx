import {
  BookOpenIcon, CalendarIcon, CircleAlertIcon, CircleCheckIcon, ClipboardCheckIcon, DatabaseIcon, FileCheck2Icon, HistoryIcon, LandmarkIcon,
  MessageSquareIcon, PauseCircleIcon, TagIcon, UserCogIcon, UsersIcon, WalletIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import type { CapacidadUsadaIa } from "@/lib/modulos/contratos-ia"
import { lempiras } from "@/lib/modulos/dinero"
import { fechaCorta } from "@/lib/modulos/formato"
import { categoriasReclamo, tiposReclamo } from "@/lib/modulos/contratos-reclamos"
import { CATEGORIAS, MODULOS, type CategoriaAccion } from "@/lib/bitacora-presentacion"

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
  if (capacidad.funcion !== "obtener_recaudacion_periodo") return <DatosIaAmpliados capacidad={capacidad} />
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

const etiqueta = (mapa: Record<string, string>, valor: string) => mapa[valor] ?? valor
const dias = (n: number | null) => (n === null ? "—" : `${n} día${n === 1 ? "" : "s"}`)
const ESTADOS_CONCILIACION: Record<string, string> = { vigente: "Vigente", desactualizada: "Desactualizada", reemplazada: "Reemplazada" }

/** Período consultado (IA-04, IA-06, IA-07, IA-11). */
function Periodo({ d }: { d: { periodo: string; desde: string; hasta: string } }) {
  return (
    <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
      <CalendarIcon className="size-3" aria-hidden="true" />{PERIODOS[d.periodo] ?? d.periodo}: del <span className="font-medium text-foreground">{fechaCorta(d.desde)}</span> al <span className="font-medium text-foreground">{fechaCorta(d.hasta)}</span>
    </p>
  )
}

/** Lista de conteos como insignias, con nombre accesible. */
function Insignias({ etiquetaLista, items }: { etiquetaLista: string; items: { clave: string; texto: string }[] }) {
  if (items.length === 0) return null
  return (
    <ul aria-label={etiquetaLista} className="flex flex-wrap gap-1.5">
      {items.map((i) => <li key={i.clave}><Badge variant="secondary">{i.texto}</Badge></li>)}
    </ul>
  )
}

type CapacidadAmpliada = Exclude<CapacidadUsadaIa, { funcion: "obtener_resumen_abonados" | "obtener_estado_cuentas" | "obtener_recaudacion_periodo" }>

/** Tarjetas de IA-04 a IA-12. Cada cifra sale tal cual de la función del backend. */
function DatosIaAmpliados({ capacidad }: { capacidad: CapacidadAmpliada }) {
  const comun = { codigo: capacidad.codigo, version: capacidad.version }
  switch (capacidad.funcion) {
    case "obtener_resumen_reclamos": {
      const d = capacidad.datos
      const pendientes = d.estados.abiertos + d.estados.enProceso
      return (
        <Card className="gap-3 py-4">
          <Encabezado icono={MessageSquareIcon} titulo="Reclamos y solicitudes" corte={d.fechaCorte} {...comun} />
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Cifra titulo="Pendientes" valor={String(pendientes)} detalle={`${d.estados.abiertos} abiertos · ${d.estados.enProceso} en proceso`} tono={pendientes > 0 ? "alerta" : undefined} />
              <Cifra titulo="Registrados en el período" valor={String(d.registradosEnPeriodo)} />
              <Cifra titulo="Atendidos en el período" valor={String(d.atendidosEnPeriodo)} />
              <Cifra titulo="Respuesta promedio" valor={d.promedioDiasRespuesta === null ? "—" : `${d.promedioDiasRespuesta} días`} compacto />
            </div>
            <Periodo d={d} />
            <Insignias etiquetaLista="Pendientes por tipo" items={d.pendientesPorTipo.map((t) => ({ clave: t.tipo, texto: `${etiqueta(tiposReclamo, t.tipo)}: ${t.cantidad} pendiente(s)` }))} />
            <Insignias etiquetaLista="Pendientes por categoría" items={d.pendientesPorCategoria.map((c) => ({ clave: c.categoria, texto: `${etiqueta(categoriasReclamo, c.categoria)}: ${c.cantidad}` }))} />
            <p className="text-xs text-muted-foreground">Total histórico: {d.estados.resueltos} resueltos y {d.estados.rechazados} rechazados.
              {d.pendienteMasAntiguoDias !== null && ` El pendiente más antiguo lleva ${dias(d.pendienteMasAntiguoDias)}.`}</p>
          </CardContent>
        </Card>
      )
    }
    case "obtener_pagos_por_verificar": {
      const d = capacidad.datos
      return (
        <Card className="gap-3 py-4">
          <Encabezado icono={ClipboardCheckIcon} titulo="Pagos por verificar" corte={d.fechaCorte} {...comun} />
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Cifra titulo="Pagos pendientes" valor={String(d.pendientes)} tono={d.pendientes > 0 ? "alerta" : undefined} />
              <Cifra titulo="Monto pendiente" valor={lempiras(d.totalPendiente)} />
              <Cifra titulo="El más antiguo" valor={dias(d.masAntiguoDias)} compacto />
              <Cifra titulo="Más de 7 días" valor={String(d.masDe7Dias)} tono={d.masDe7Dias > 0 ? "alerta" : undefined} />
            </div>
            <Insignias etiquetaLista="Pendientes por método de pago" items={d.porMetodo.map((m) => ({ clave: m.metodo, texto: `${METODOS[m.metodo] ?? m.metodo}: ${lempiras(m.total)} (${m.pagos})` }))} />
          </CardContent>
        </Card>
      )
    }
    case "obtener_resumen_suspensiones": {
      const d = capacidad.datos
      return (
        <Card className="gap-3 py-4">
          <Encabezado icono={PauseCircleIcon} titulo="Suspensiones y reconexiones" corte={d.fechaCorte} {...comun} />
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Cifra titulo="Suspendidas ahora" valor={String(d.suspendidasAhora)} />
              <Cifra titulo="Por suspender" valor={String(d.activasParaSuspender)} detalle={`Desde ${d.mesesParaSuspender} mes(es) de mora`} tono={d.activasParaSuspender > 0 ? "alerta" : undefined} />
              <Cifra titulo="Suspensiones del período" valor={String(d.suspensionesEnPeriodo)} />
              <Cifra titulo="Reconexiones del período" valor={String(d.reconexionesEnPeriodo)} />
            </div>
            <Periodo d={d} />
            <p className="text-xs text-muted-foreground">Suspensiones sin reconectar: {d.sinReconectar}.</p>
          </CardContent>
        </Card>
      )
    }
    case "obtener_resumen_financiero": {
      const d = capacidad.datos
      return (
        <Card className="gap-3 py-4">
          <Encabezado icono={LandmarkIcon} titulo="Resumen financiero" corte={d.fechaCorte} {...comun} />
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Cifra titulo="Saldo total hoy" valor={lempiras(d.saldoTotal)} detalle={`${d.cuentas.length} cuenta(s) activa(s)`} />
              <Cifra titulo="Ingresos" valor={lempiras(d.ingresos)} />
              <Cifra titulo="Gastos" valor={lempiras(d.egresos)} />
              <Cifra titulo="Resultado" valor={lempiras(d.resultado)} detalle={`${d.movimientos} movimiento(s)`} tono={d.resultado.startsWith("-") ? "alerta" : undefined} />
            </div>
            <Periodo d={d} />
            <Insignias etiquetaLista="Saldo por cuenta" items={d.cuentas.map((c, i) => ({ clave: `${c.nombre}-${i}`, texto: `${c.nombre}: ${lempiras(c.saldo)}` }))} />
            <Insignias etiquetaLista="Gastos por categoría" items={d.gastosPorCategoria.map((g) => ({ clave: g.categoria, texto: `${g.categoria}: ${lempiras(g.total)}` }))} />
          </CardContent>
        </Card>
      )
    }
    case "obtener_estado_conciliaciones": {
      const d = capacidad.datos
      const u = d.ultima
      return (
        <Card className="gap-3 py-4">
          <Encabezado icono={FileCheck2Icon} titulo="Estado de las conciliaciones" corte={d.fechaCorte} {...comun} />
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Cifra titulo="Vigentes" valor={String(d.vigentes)} />
              <Cifra titulo="Desactualizadas" valor={String(d.desactualizadas)} tono={d.desactualizadas > 0 ? "alerta" : undefined} />
              <Cifra titulo="Con diferencia" valor={String(d.conDiferencia)} tono={d.conDiferencia > 0 ? "alerta" : undefined} />
              <Cifra titulo="Reemplazadas" valor={String(d.reemplazadas)} />
            </div>
            {u ? (
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                <span>Última: <span className="font-medium text-foreground">{u.origen ?? (u.tipoOrigen === "banco" ? "Banco" : "Cuenta")}</span>, del {fechaCorta(u.desde)} al {fechaCorta(u.hasta)}, generada el {fechaCorta(u.generadaEl)}.</span>
                <Badge variant="outline">{etiqueta(ESTADOS_CONCILIACION, u.estado)}</Badge>
                {u.cuadra === true && <Badge variant="secondary"><CircleCheckIcon aria-hidden="true" />Cuadró</Badge>}
                {u.cuadra === false && u.diferenciaTotal !== null && <Badge variant="destructive"><CircleAlertIcon aria-hidden="true" />Diferencia {lempiras(u.diferenciaTotal)}</Badge>}
              </div>
            ) : <p className="text-xs text-muted-foreground">Todavía no hay conciliaciones.</p>}
          </CardContent>
        </Card>
      )
    }
    case "obtener_tarifas_y_reglas": {
      const d = capacidad.datos
      return (
        <Card className="gap-3 py-4">
          <Encabezado icono={TagIcon} titulo="Tarifas y reglas de la junta" corte={d.fechaCorte} {...comun} />
          <CardContent className="space-y-3">
            {d.reglas ? (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Cifra titulo="Vence el día" valor={String(d.reglas.diaVencimiento)} detalle="De cada mes" />
                <Cifra titulo="Suspensión desde" valor={`${d.reglas.mesesParaSuspender} mes(es)`} detalle="De mora" compacto />
                <Cifra titulo="Reconexión" valor={lempiras(d.reglas.costoReconexion)} />
                <Cifra titulo="Conexión nueva" valor={lempiras(d.reglas.costoConexionNueva)} />
              </div>
            ) : <p className="text-xs text-muted-foreground">Tu rol no puede ver las reglas de cobro de la junta.</p>}
            <Insignias etiquetaLista="Tarifas vigentes" items={d.tarifas.map((t) => ({ clave: t.tipo,
              texto: `${t.tipo}: ${t.montoMensual === null ? "sin precio vigente" : `${lempiras(t.montoMensual)} al mes`} · ${t.conexiones} conexión(es)` }))} />
            <p className="text-xs text-muted-foreground">{d.sectores} sector(es) y {d.calles} calle(s) activos.
              {d.conexionesSinTarifa > 0 && ` ${d.conexionesSinTarifa} conexión(es) sin tarifa aplicable.`}
              {d.reglas && ` Tercera edad desde los ${d.reglas.edadTerceraEdad} años.`}</p>
          </CardContent>
        </Card>
      )
    }
    case "obtener_resumen_usuarios": {
      const d = capacidad.datos
      return (
        <Card className="gap-3 py-4">
          <Encabezado icono={UserCogIcon} titulo="Usuarios y roles" corte={d.fechaCorte} {...comun} />
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Cifra titulo="Cuentas activas" valor={String(d.usuarios.activos)} detalle={`De ${d.usuarios.total} en total`} />
              <Cifra titulo="Inactivas" valor={String(d.usuarios.inactivos)} />
              <Cifra titulo="Activas sin rol" valor={String(d.usuarios.activosSinRol)} tono={d.usuarios.activosSinRol > 0 ? "alerta" : undefined} />
              <Cifra titulo="Invitaciones pendientes" valor={d.invitaciones ? String(d.invitaciones.pendientes) : "—"} detalle={d.invitaciones ? `${d.invitaciones.vencidas} vencida(s)` : "Sin permiso para verlas"} />
            </div>
            <Insignias etiquetaLista="Personas por rol" items={d.porRol.map((r) => ({ clave: r.rol, texto: `${r.rol}: ${r.usuarios}` }))} />
          </CardContent>
        </Card>
      )
    }
    case "obtener_actividad_bitacora": {
      const d = capacidad.datos
      return (
        <Card className="gap-3 py-4">
          <Encabezado icono={HistoryIcon} titulo="Actividad en la bitácora" corte={d.fechaCorte} {...comun} />
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Cifra titulo="Eventos" valor={String(d.totalEventos)} />
              <Cifra titulo="Personas" valor={String(d.personas)} />
              <Cifra titulo="Anulaciones" valor={String(d.porCategoria.anulacion)} tono={d.porCategoria.anulacion > 0 ? "alerta" : undefined} />
              <Cifra titulo="Último evento" valor={d.ultimoEvento ?? "—"} compacto />
            </div>
            <Periodo d={d} />
            <Insignias etiquetaLista="Eventos por tipo de acción" items={(Object.keys(CATEGORIAS) as CategoriaAccion[]).map((c) => ({ clave: c, texto: `${CATEGORIAS[c].etiqueta}: ${d.porCategoria[c]}` }))} />
            <Insignias etiquetaLista="Eventos por módulo" items={d.porModulo.map((m) => ({ clave: m.modulo, texto: `${etiqueta(MODULOS, m.modulo)}: ${m.eventos}` }))} />
          </CardContent>
        </Card>
      )
    }
    case "obtener_guia_de_uso": {
      const d = capacidad.datos
      return (
        <Card className="gap-3 py-4">
          <CardHeader className="gap-1">
            <CardTitle className="flex flex-wrap items-center gap-2 text-sm"><BookOpenIcon className="size-4 text-primary" aria-hidden="true" />{d.titulo}
              <Badge variant="outline" className="font-mono text-[10px]">{capacidad.codigo} · v{capacidad.version}</Badge></CardTitle>
            <CardDescription className="text-xs">{d.ubicacion}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <ol aria-label="Pasos" className="list-decimal space-y-1 pl-5 text-sm">{d.pasos.map((p, i) => <li key={i}>{p}</li>)}</ol>
            {d.notas.length > 0 && <ul aria-label="Notas" className="list-disc space-y-0.5 pl-5 text-xs text-muted-foreground">{d.notas.map((n, i) => <li key={i}>{n}</li>)}</ul>}
            {d.permisoNombre && (d.tienesPermiso
              ? <Badge variant="secondary"><CircleCheckIcon aria-hidden="true" />Tu rol tiene el permiso «{d.permisoNombre}»</Badge>
              : <Badge variant="destructive"><CircleAlertIcon aria-hidden="true" />Tu rol no tiene el permiso «{d.permisoNombre}»</Badge>)}
          </CardContent>
        </Card>
      )
    }
  }
}
