import type {
  Categoria, Conciliacion, Cuenta, GastoCategoria, Mapeo, Movimiento, MovimientosRespuesta, Recaudacion, ResumenMensual, ResumenTrimestral,
} from "../modulos/contratos.ts"
import type { Consulta } from "../modulos/fuente.ts"
import { aCentavos, aTexto, finDeMes, HOY, sumarMeses, type EstadoDemo } from "./base.ts"
import { cuentasConSaldo, gastosPorCategoria, recaudacionPorConcepto, resumenMensual, resumenTrimestral, saldoCuentaA } from "./vistas.ts"

/* Lo que devolvería el servidor en Finanzas: mismos filtros, orden y paginación que el contrato. */

const incluye = (texto: string, busqueda: unknown) => !busqueda || texto.toLowerCase().includes(String(busqueda).toLowerCase())
const suma = (valores: number[]) => valores.reduce((a, b) => a + b, 0)
const mes = (fecha: string) => `${fecha.slice(0, 7)}-01`

export function consultarCuentas(e: EstadoDemo, c: Consulta): Cuenta[] {
  return cuentasConSaldo(e).filter((x) => !c.estado || x.estado === c.estado).sort((a, b) => a.cuentaId - b.cuentaId)
}

/** `resumen` se calcula sobre los movimientos registrados que cumplen los filtros, sin paginar. */
export function consultarMovimientos(e: EstadoDemo, c: Consulta): MovimientosRespuesta {
  const filtrados = e.movimientos
    .filter((m) => !c.tipo || m.tipoMovimiento === c.tipo)
    .filter((m) => !c.cuentaId || m.cuentaId === Number(c.cuentaId))
    .filter((m) => !c.categoriaId || m.categoriaId === Number(c.categoriaId))
    .filter((m) => !c.estado || m.estado === c.estado)
    .filter((m) => !c.desde || m.fecha >= String(c.desde))
    .filter((m) => !c.hasta || m.fecha <= String(c.hasta))
    .filter((m) => !c.q || incluye(`${m.descripcion} ${m.comprobanteRef ?? ""} ${m.categoria} ${m.cuentaAlias ?? ""}`, c.q))
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.movimientoId - a.movimientoId)
  const vigentes = filtrados.filter((m) => m.estado === "registrado")
  const ingresos = suma(vigentes.filter((m) => m.tipoMovimiento === "ingreso").map((m) => aCentavos(m.monto)))
  const egresos = suma(vigentes.filter((m) => m.tipoMovimiento === "egreso").map((m) => aCentavos(m.monto)))
  const limite = Math.min(500, Math.max(1, Number(c.limit ?? 50)))
  const desde = Math.max(0, Number(c.offset ?? 0))
  return {
    items: filtrados.slice(desde, desde + limite) as Movimiento[],
    total: filtrados.length,
    resumen: { ingresos: aTexto(ingresos), egresos: aTexto(egresos), neto: aTexto(ingresos - egresos) },
  }
}

export const consultarMovimientoDetalle = (e: EstadoDemo, id: number): Movimiento | null => e.movimientos.find((m) => m.movimientoId === id) ?? null

/** Cierre de cada cuenta activa a una fecha: lo calculado desde el libro contra lo registrado (si existe). */
export function consultarConciliacion(e: EstadoDemo, c: Consulta): Conciliacion[] {
  const corte = String(c.fechaCorte ?? finDeMes(sumarMeses(`${HOY.slice(0, 7)}-01`, -1)))
  return e.cuentas.filter((x) => x.estado === "activo").map((cuenta) => {
    const calculado = saldoCuentaA(cuenta.saldoInicial, cuenta.cuentaId, e.movimientos, corte)
    const registrado = e.saldos.find((s) => s.cuentaId === cuenta.cuentaId && s.fechaCorte === corte)
    return {
      cuentaId: cuenta.cuentaId, alias: cuenta.alias, saldoRegistrado: registrado?.saldo ?? null, saldoCalculado: aTexto(calculado),
      diferencia: registrado ? aTexto(aCentavos(registrado.saldo) - calculado) : null,
    }
  })
}

export function consultarCategorias(e: EstadoDemo, c: Consulta): Categoria[] {
  return e.categorias
    .filter((x) => !c.tipo || x.tipo === c.tipo)
    .filter((x) => !c.estado || x.estado === c.estado)
    .filter((x) => !c.q || incluye(x.nombre, c.q))
    .sort((a, b) => a.tipo.localeCompare(b.tipo) || a.categoriaId - b.categoriaId)
}

export function consultarMapeo(e: EstadoDemo): Mapeo[] {
  return e.mapeo.map((m) => ({ tipoCargo: m.tipoCargo, categoriaId: m.categoriaId, categoria: e.categorias.find((x) => x.categoriaId === m.categoriaId)?.nombre ?? "" }))
}

export function consultarResumenMensual(e: EstadoDemo, c: Consulta): ResumenMensual[] {
  return resumenMensual(e).filter((r) => (!c.desde || r.mes >= mes(String(c.desde))) && (!c.hasta || r.mes <= String(c.hasta)))
}

export function consultarResumenTrimestral(e: EstadoDemo, c: Consulta): ResumenTrimestral[] {
  return resumenTrimestral(e).filter((r) => !c.anio || r.anio === Number(c.anio))
}

export function consultarGastosCategoria(e: EstadoDemo, c: Consulta): GastoCategoria[] {
  return gastosPorCategoria(e).filter((r) => (!c.desde || r.mes >= mes(String(c.desde))) && (!c.hasta || r.mes <= String(c.hasta)))
}

export function consultarRecaudacion(e: EstadoDemo, c: Consulta): Recaudacion[] {
  return recaudacionPorConcepto(e).filter((r) => (!c.desde || r.fechaPago >= String(c.desde)) && (!c.hasta || r.fechaPago <= String(c.hasta)))
}
