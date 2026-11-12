import type {
  Cargo, ConexionTarifa, ConexionTarifaDetalle, Cuenta, Moroso, Movimiento, PagoPorVerificar, PreviaMensualidades,
} from "../modulos/contratos.ts"
import {
  aCentavos, aTexto, CALLES, diasEntre, EDAD_TERCERA_EDAD, edadA, finDeMes, HOY, SECTORES, sumarMeses,
  TARIFAS_DESDE, tipoTarifaDe, UMBRAL_MESES, type EstadoDemo,
} from "./base.ts"

/*
 * «Vistas» calculadas desde el estado base, igual que las vistas del diccionario de datos.
 * Así cualquier cambio hecho en demostración (pagos, anulaciones…) se refleja de forma coherente en todo el módulo.
 */

const suma = (valores: number[]) => valores.reduce((a, b) => a + b, 0)
const firmado = (m: Movimiento) => (m.tipoMovimiento === "ingreso" ? 1 : -1) * aCentavos(m.monto)

export function proyectarCargos(estado: EstadoDemo): Cargo[] {
  const aplicado = new Map<number, number>()
  for (const pago of estado.pagos) {
    if (pago.estado !== "registrado") continue
    for (const linea of pago.detalle) aplicado.set(linea.cargoId, (aplicado.get(linea.cargoId) ?? 0) + aCentavos(linea.montoAplicado))
  }
  return estado.cargos.map((c): Cargo => {
    const monto = aCentavos(c.monto)
    const saldo = monto - (aplicado.get(c.cargoId) ?? 0)
    const situacion = c.anulado ? "anulado" : saldo <= 0 ? "pagado" : saldo < monto ? "parcial" : "pendiente"
    return { ...c, saldo: aTexto(saldo), estado: situacion }
  })
}

export const saldoCuentaA = (saldoInicial: string, cuentaId: number, movimientos: Movimiento[], hasta: string) =>
  aCentavos(saldoInicial) +
  suma(movimientos.filter((m) => m.cuentaId === cuentaId && m.estado === "registrado" && m.fecha <= hasta).map(firmado))

export const cuentasConSaldo = (estado: EstadoDemo): Cuenta[] =>
  estado.cuentas.map((c) => ({ ...c, saldoCalculado: aTexto(saldoCuentaA(c.saldoInicial, c.cuentaId, estado.movimientos, "9999-12-31")) }))

const enmascarar = (dni: string) => `${dni.slice(0, 4)}${"•".repeat(Math.max(0, dni.length - 4))}`

export function morosos(estado: EstadoDemo, hoy = HOY): Moroso[] {
  const vencidos = proyectarCargos(estado).filter((c) => c.estado !== "anulado" && aCentavos(c.saldo) > 0 && c.fechaVencimiento < hoy)
  const filas: Moroso[] = []
  for (const conexion of estado.conexiones) {
    const suyos = vencidos.filter((c) => c.conexionId === conexion.conexionId)
    if (!suyos.length) continue
    const abonado = estado.abonados.find((a) => a.abonadoId === conexion.abonadoId)!
    const mensualidades = suyos.filter((c) => c.tipo === "mensualidad")
    const periodos = [...new Set(mensualidades.map((c) => c.periodo!))].sort()
    const deudaMensualidades = suma(mensualidades.map((c) => aCentavos(c.saldo)))
    const deudaTotal = suma(suyos.map((c) => aCentavos(c.saldo)))
    filas.push({
      conexionId: conexion.conexionId, codigo: conexion.codigo, abonadoId: abonado.abonadoId, dni: enmascarar(abonado.dni),
      nombreCompleto: abonado.nombre, sector: SECTORES.find((s) => s.sectorId === conexion.sectorId)!.nombre,
      calle: CALLES.find((c) => c.calleId === conexion.calleId)?.nombre ?? null, bloque: conexion.bloque, numeroCasa: conexion.numeroCasa,
      estadoConexion: conexion.estado, mesesAdeudados: periodos.length, deudaMensualidades: aTexto(deudaMensualidades),
      deudaOtros: aTexto(deudaTotal - deudaMensualidades), deudaTotal: aTexto(deudaTotal),
      desdePeriodo: periodos[0] ?? null, hastaPeriodo: periodos[periodos.length - 1] ?? null,
      umbralMeses: UMBRAL_MESES, candidataSuspension: conexion.estado === "activa" && periodos.length >= UMBRAL_MESES,
    })
  }
  return filas.sort((a, b) => aCentavos(b.deudaTotal) - aCentavos(a.deudaTotal))
}

export function conexionesTarifa(estado: EstadoDemo): ConexionTarifa[] {
  return estado.conexiones.map((c) => {
    const abonado = estado.abonados.find((a) => a.abonadoId === c.abonadoId)!
    const tipo = tipoTarifaDe(c, abonado)
    const edad = edadA(abonado.fechaNacimiento)
    return {
      conexionId: c.conexionId, codigo: c.codigo, abonadoId: abonado.abonadoId, abonado: abonado.nombre,
      fechaNacimiento: abonado.fechaNacimiento, edad, esTerceraEdad: edad >= EDAD_TERCERA_EDAD, tieneCisterna: c.tieneCisterna,
      tieneExcepcion: c.excepcionTipoId !== null, tipoTarifaId: tipo.tipoTarifaId, tarifa: tipo.codigo, montoVigente: aTexto(tipo.monto),
    }
  })
}

export function detalleTarifa(estado: EstadoDemo, conexionId: number): ConexionTarifaDetalle | null {
  const base = conexionesTarifa(estado).find((c) => c.conexionId === conexionId)
  const conexion = estado.conexiones.find((c) => c.conexionId === conexionId)
  if (!base || !conexion) return null
  const tipo = tipoTarifaDe(conexion, estado.abonados.find((a) => a.abonadoId === conexion.abonadoId)!)
  return {
    ...base, tipoTarifaNombre: tipo.nombre, requiereTerceraEdad: tipo.requiereTerceraEdad, requiereCisterna: tipo.requiereCisterna,
    vigenteDesde: TARIFAS_DESDE, vigenteHasta: null, origen: conexion.excepcionTipoId !== null ? "excepcion" : "abonado",
    edadTerceraEdadJunta: EDAD_TERCERA_EDAD,
  }
}

export function pagosPorVerificar(estado: EstadoDemo, hoy = HOY): PagoPorVerificar[] {
  return estado.pagos
    .filter((p) => p.estado === "registrado" && p.estadoVerificacion === "pendiente")
    .map((p) => ({
      pagoId: p.pagoId, numeroRecibo: p.numeroRecibo, fechaPago: p.fechaPago, metodo: p.metodo,
      referenciaComprobante: p.referenciaComprobante, total: p.total, conexion: p.conexionCodigo, diasPendiente: diasEntre(p.fechaPago, hoy),
    }))
}

export function previaMensualidades(estado: EstadoDemo, periodo: string): PreviaMensualidades {
  const primero = `${periodo.slice(0, 7)}-01`
  const activas = estado.conexiones.filter((c) => c.estado === "activa")
  const existentes = new Set(estado.cargos.filter((c) => c.tipo === "mensualidad" && c.periodo === primero && !c.anulado).map((c) => c.conexionId))
  const faltantes = activas.filter((c) => !existentes.has(c.conexionId))
  const monto = suma(faltantes.map((c) => tipoTarifaDe(c, estado.abonados.find((a) => a.abonadoId === c.abonadoId)!).monto))
  return {
    periodo: primero, conexionesActivas: activas.length, porCrear: faltantes.length,
    yaExistentes: activas.length - faltantes.length, sinTarifa: 0, montoEstimado: aTexto(monto),
  }
}

/* ---------- Informes (vw_resumen_*, vw_gastos_por_mes_categoria, vw_recaudacion_por_concepto) ---------- */

const registrados = (estado: EstadoDemo) => estado.movimientos.filter((m) => m.estado === "registrado")
const mesDe = (fecha: string) => `${fecha.slice(0, 7)}-01`

export function resumenMensual(estado: EstadoDemo) {
  const meses = new Map<string, { ingresos: number; egresos: number }>()
  for (const m of registrados(estado)) {
    const fila = meses.get(mesDe(m.fecha)) ?? { ingresos: 0, egresos: 0 }
    if (m.tipoMovimiento === "ingreso") fila.ingresos += aCentavos(m.monto)
    else fila.egresos += aCentavos(m.monto)
    meses.set(mesDe(m.fecha), fila)
  }
  return [...meses.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([mes, f]) => ({
    mes, ingresos: aTexto(f.ingresos), egresos: aTexto(f.egresos), resultadoNeto: aTexto(f.ingresos - f.egresos),
  }))
}

export function resumenTrimestral(estado: EstadoDemo, hoy = HOY) {
  const movimientos = registrados(estado)
  const trimestres = new Map<string, { anio: number; trimestre: number }>()
  for (const m of movimientos) {
    const anio = Number(m.fecha.slice(0, 4))
    const trimestre = Math.floor((Number(m.fecha.slice(5, 7)) - 1) / 3) + 1
    trimestres.set(`${anio}-${trimestre}`, { anio, trimestre })
  }
  const mensualidad = estado.mapeo.find((x) => x.tipoCargo === "mensualidad")?.categoriaId
  const activas = estado.cuentas.filter((c) => c.estado === "activo")
  return [...trimestres.values()].sort((a, b) => a.anio - b.anio || a.trimestre - b.trimestre).map(({ anio, trimestre }) => {
    const inicio = `${anio}-${String((trimestre - 1) * 3 + 1).padStart(2, "0")}-01`
    const fin = finDeMes(sumarMeses(inicio, 2))
    const previos = suma(movimientos.filter((m) => m.fecha < inicio).map(firmado))
    const enTrimestre = movimientos.filter((m) => m.fecha >= inicio && m.fecha <= fin)
    const ingresos = enTrimestre.filter((m) => m.tipoMovimiento === "ingreso")
    const ingresosMensualidades = suma(ingresos.filter((m) => m.categoriaId === mensualidad).map(firmado))
    const otrosIngresos = suma(ingresos.filter((m) => m.categoriaId !== mensualidad).map(firmado))
    const gastos = suma(enTrimestre.filter((m) => m.tipoMovimiento === "egreso").map((m) => aCentavos(m.monto)))
    const saldoInicial = suma(activas.map((c) => aCentavos(c.saldoInicial))) + previos
    const saldoCalculado = saldoInicial + ingresosMensualidades + otrosIngresos - gastos
    const cortes = estado.saldos.filter((s) => s.fechaCorte === fin)
    const registrado = fin < hoy && cortes.length === activas.length ? suma(cortes.map((s) => aCentavos(s.saldo))) : null
    return {
      anio, trimestre, inicio, fin, saldoInicial: aTexto(saldoInicial), ingresosMensualidades: aTexto(ingresosMensualidades),
      otrosIngresos: aTexto(otrosIngresos), gastos: aTexto(gastos), saldoCalculado: aTexto(saldoCalculado),
      saldoRegistrado: registrado === null ? null : aTexto(registrado), diferencia: registrado === null ? null : aTexto(registrado - saldoCalculado),
    }
  })
}

export function gastosPorCategoria(estado: EstadoDemo) {
  const grupos = new Map<string, { mes: string; categoriaId: number; categoria: string; cantidad: number; total: number }>()
  for (const m of registrados(estado).filter((x) => x.tipoMovimiento === "egreso")) {
    const clave = `${mesDe(m.fecha)}|${m.categoriaId}`
    const g = grupos.get(clave) ?? { mes: mesDe(m.fecha), categoriaId: m.categoriaId, categoria: m.categoria, cantidad: 0, total: 0 }
    g.cantidad += 1
    g.total += aCentavos(m.monto)
    grupos.set(clave, g)
  }
  return [...grupos.values()].sort((a, b) => a.mes.localeCompare(b.mes) || a.categoriaId - b.categoriaId).map((g) => ({
    mes: g.mes, categoriaId: g.categoriaId, categoria: g.categoria, cantidadMovimientos: g.cantidad, totalEgresos: aTexto(g.total),
  }))
}

export function recaudacionPorConcepto(estado: EstadoDemo) {
  const vigentes = new Set(estado.cargos.filter((c) => !c.anulado).map((c) => c.cargoId))
  const grupos = new Map<string, { fechaPago: string; concepto: Cargo["tipo"]; aplicaciones: number; total: number }>()
  for (const pago of estado.pagos.filter((p) => p.estado === "registrado")) {
    for (const linea of pago.detalle.filter((l) => vigentes.has(l.cargoId))) {
      const clave = `${pago.fechaPago}|${linea.tipo}`
      const g = grupos.get(clave) ?? { fechaPago: pago.fechaPago, concepto: linea.tipo, aplicaciones: 0, total: 0 }
      g.aplicaciones += 1
      g.total += aCentavos(linea.montoAplicado)
      grupos.set(clave, g)
    }
  }
  return [...grupos.values()].sort((a, b) => a.fechaPago.localeCompare(b.fechaPago)).map((g) => ({
    fechaPago: g.fechaPago, concepto: g.concepto, aplicaciones: g.aplicaciones, montoRecaudado: aTexto(g.total),
  }))
}
