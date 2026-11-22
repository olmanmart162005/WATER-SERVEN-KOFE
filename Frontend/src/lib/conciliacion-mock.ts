/**
 * DATOS DE EJEMPLO de la propuesta del módulo Conciliación. Nada de esto viene del servidor ni se guarda: sirve para
 * mostrar el diseño con cifras coherentes entre sí (el historial, el detalle, los reportes y el asistente salen de los
 * mismos movimientos). Cuando el DBA aplique la migración 026 y Backend publique la función, se reemplaza por la API.
 */

export type CuentaMock = { id: number; banco: string; cuenta: string }
export const CUENTAS: CuentaMock[] = [
  { id: 1, banco: "Efectivo", cuenta: "Caja general" },
  { id: 2, banco: "Banco Atlántida", cuenta: "21000012341" },
  { id: 3, banco: "Banco de Occidente", cuenta: "13400987652" },
]
const SALDO_INICIAL_ANIO: Record<number, number> = { 1: 1500, 2: 8000, 3: 12000 }

export const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]
export const nombreMes = (mes: number) => MESES[mes - 1]!.replace(/^./, (c) => c.toUpperCase())
export const periodoDe = (mes: number) => `${nombreMes(mes)} 2026`

/** Cuánto vale un mes en el que ya se conciliaron todos: el último mes cerrado del ejemplo. */
export const ULTIMO_MES_CERRADO = 10
/** El «hoy» del ejemplo: el asistente propone conciliar noviembre de forma parcial. */
export const HOY_EJEMPLO = { dia: 22, mes: 11 }

export type GrupoMov = "mensualidades" | "reconexion" | "otros-ingresos" | "gasto"
export type Mov = { dia: number; concepto: string; tipo: "ingreso" | "egreso"; monto: number; grupo: GrupoMov; categoria: string }

const escala = (base: number, mes: number) => Math.round((base * (1 + 0.02 * mes)) / 5) * 5
const recibo = (mes: number, i: number) => `SIS-${String(mes * 12 + i).padStart(6, "0")}`

/** Movimientos del libro de una cuenta en un mes (el mismo en todo el ejemplo). */
export function movimientosDe(cuentaId: number, mes: number): Mov[] {
  const ingreso = (dia: number, concepto: string, monto: number, grupo: GrupoMov, categoria: string): Mov => ({ dia, concepto, tipo: "ingreso", monto, grupo, categoria })
  const egreso = (dia: number, concepto: string, monto: number, categoria: string): Mov => ({ dia, concepto, tipo: "egreso", monto, grupo: "gasto", categoria })
  if (cuentaId === 1) {
    const dias = [3, 7, 12, 18, 24, 27]
    const bases = [330, 660, 550, 880, 440, 330]
    return [
      ...dias.map((d, i) => ingreso(d, `Ingreso por recibo ${recibo(mes, i + 1)}`, escala(bases[i]!, mes), "mensualidades", "Mensualidades")),
      ...(mes % 3 === 0 ? [ingreso(21, `Ingreso por recibo ${recibo(mes, 9)} (reconexión)`, 110, "reconexion", "Reconexiones")] : []),
      egreso(5, "Compra de cloro", escala(250, mes), "Cloro y químicos"),
      ...(mes % 3 === 0 ? [egreso(15, "Reparación de tubería", 400, "Mantenimiento y reparaciones")] : []),
      egreso(28, "Pago de operador", 900, "Pago de operador"),
    ]
  }
  if (cuentaId === 2) {
    return [
      ingreso(10, "Depósito de cobros del mes", escala(6200, mes), "mensualidades", "Mensualidades"),
      ingreso(25, "Transferencia de abonados", escala(1500, mes), "mensualidades", "Mensualidades"),
      egreso(20, "Pago de energía eléctrica", 2800 + mes * 60, "Energía eléctrica"),
      egreso(30, "Comisión bancaria", 35, "Comisiones bancarias"),
    ]
  }
  return [
    ...(mes === 4 ? [ingreso(9, "Aporte de la comunidad para obras", 3000, "otros-ingresos", "Otros ingresos")] : []),
    ...(mes === 7 ? [egreso(14, "Compra de bomba sumergible", 4200, "Equipo y obras")] : []),
    ingreso(30, "Intereses ganados", 18 + mes, "otros-ingresos", "Otros ingresos"),
  ]
}

export type FilaReporte = {
  cuentaId: number; banco: string; cuenta: string; fecha: string; concepto: string
  debe: number; haber: number; saldo: number; tipo: "saldo_inicial" | "movimiento"
}
const iso = (mes: number, dia: number) => `2026-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`

export type CierreCuenta = {
  cuentaId: number; saldoInicial: number; ingresos: number; egresos: number; saldoFinal: number
  /** Lo que dice el extracto o el arqueo; la diferencia es saldoReal − saldoFinal. */
  saldoReal: number; diferencia: number
}
/** Diferencias del ejemplo entre el libro y el saldo real, por «mes-cuenta». */
const DIFERENCIAS: Record<string, number> = { "3-1": -20, "10-2": -35 }

const memo = new Map<number, CierreCuenta[]>()
/** Cierre de todas las cuentas de un mes: encadena cada mes con el anterior (el saldo final de uno es el inicial del siguiente). */
export function cierreDelMes(mes: number): CierreCuenta[] {
  const guardado = memo.get(mes)
  if (guardado) return guardado
  const inicial = (cuentaId: number) => (mes === 1 ? SALDO_INICIAL_ANIO[cuentaId]! : cierreDelMes(mes - 1).find((c) => c.cuentaId === cuentaId)!.saldoFinal)
  const resultado = CUENTAS.map((c) => {
    const movs = movimientosDe(c.id, mes)
    const ingresos = movs.filter((m) => m.tipo === "ingreso").reduce((a, m) => a + m.monto, 0)
    const egresos = movs.filter((m) => m.tipo === "egreso").reduce((a, m) => a + m.monto, 0)
    const saldoInicial = inicial(c.id)
    const saldoFinal = saldoInicial + ingresos - egresos
    const diferencia = DIFERENCIAS[`${mes}-${c.id}`] ?? 0
    return { cuentaId: c.id, saldoInicial, ingresos, egresos, saldoFinal, saldoReal: saldoFinal + diferencia, diferencia }
  })
  memo.set(mes, resultado)
  return resultado
}

/** Filas del reporte «auxiliar de bancos»: Banco, Cuenta, Fecha, Concepto, Debe, Haber, Saldo. El saldo inicial va en Debe. */
export function filasDelMes(mes: number, soloCuenta?: number): FilaReporte[] {
  const filas: FilaReporte[] = []
  for (const c of CUENTAS.filter((x) => soloCuenta === undefined || x.id === soloCuenta)) {
    const cierre = cierreDelMes(mes).find((x) => x.cuentaId === c.id)!
    let saldo = cierre.saldoInicial
    filas.push({ cuentaId: c.id, banco: c.banco, cuenta: c.cuenta, fecha: iso(mes, 1), concepto: "Saldo inicial", debe: cierre.saldoInicial, haber: 0, saldo, tipo: "saldo_inicial" })
    for (const m of [...movimientosDe(c.id, mes)].sort((a, b) => a.dia - b.dia)) {
      saldo += m.tipo === "ingreso" ? m.monto : -m.monto
      filas.push({ cuentaId: c.id, banco: c.banco, cuenta: c.cuenta, fecha: iso(mes, m.dia), concepto: m.concepto, debe: m.tipo === "ingreso" ? m.monto : 0, haber: m.tipo === "egreso" ? m.monto : 0, saldo, tipo: "movimiento" })
    }
  }
  return filas
}

export type EstadoConciliacion = "vigente" | "reemplazada" | "desactualizada"
export type ConciliacionMock = {
  id: number; mes: number; periodo: string; desde: string; hasta: string; cuentas: string
  totalDebe: number; totalHaber: number; saldoFinal: number; diferencia: number
  generadoPor: string; generadoEn: string; estado: EstadoConciliacion; nota?: string
}
const ULTIMO_DIA = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

function cabecera(id: number, mes: number, estado: EstadoConciliacion, generadoEn: string, nota?: string): ConciliacionMock {
  const cierre = cierreDelMes(mes)
  const saldoInicial = cierre.reduce((a, c) => a + c.saldoInicial, 0)
  const ingresos = cierre.reduce((a, c) => a + c.ingresos, 0)
  const egresos = cierre.reduce((a, c) => a + c.egresos, 0)
  return {
    id, mes, periodo: periodoDe(mes), desde: iso(mes, 1), hasta: iso(mes, ULTIMO_DIA[mes - 1]!), cuentas: "Todas (3)",
    totalDebe: saldoInicial + ingresos, totalHaber: egresos, saldoFinal: saldoInicial + ingresos - egresos,
    diferencia: cierre.reduce((a, c) => a + c.diferencia, 0), generadoPor: "Marta Ordóñez · Tesorera", generadoEn, estado, nota,
  }
}

/** Historial: una conciliación por mes; julio se volvió a generar (la anterior queda «reemplazada») y septiembre quedó desactualizada. */
export const HISTORIAL: ConciliacionMock[] = [
  ...[10, 9, 8].map((mes) => cabecera(mes, mes, mes === 9 ? "desactualizada" : "vigente", iso(mes + 1, mes === 9 ? 3 : 2) + "T09:12",
    mes === 9 ? "Se anuló 1 movimiento del periodo el 12/10/2026, después de generar esta conciliación." : undefined)),
  cabecera(7, 7, "vigente", "2026-08-09T15:40"),
  cabecera(70, 7, "reemplazada", "2026-08-02T10:05", "Se volvió a generar el 09/08/2026 al corregir un gasto sin categoría."),
  ...[6, 5, 4, 3, 2, 1].map((mes) => cabecera(mes, mes, "vigente", iso(mes + 1, 2) + "T09:30")),
]
export const conciliacionPorId = (id: number) => HISTORIAL.find((c) => c.id === id)

/* ---------- Reportes ---------- */
export type MesSerie = {
  mes: number; nombre: string; saldoInicial: number; ingresos: number; egresos: number; resultado: number; saldoFinal: number
  emitido: number; cobrado: number; pendienteVerificar: number; recaudacion: number
  /** Lo emitido y aún no cobrado, acumulado desde enero. */
  porCobrar: number
}
const PENDIENTES: Record<number, number> = { 9: 110, 10: 330 }
export function serieMensual(): MesSerie[] {
  let porCobrar = 0
  return Array.from({ length: ULTIMO_MES_CERRADO }, (_, i) => {
    const mes = i + 1
    const cierre = cierreDelMes(mes)
    const ingresos = cierre.reduce((a, c) => a + c.ingresos, 0)
    const egresos = cierre.reduce((a, c) => a + c.egresos, 0)
    const cobrado = CUENTAS.flatMap((c) => movimientosDe(c.id, mes)).filter((m) => m.grupo === "mensualidades" || m.grupo === "reconexion").reduce((a, m) => a + m.monto, 0)
    const emitido = 13200 + (mes % 3 === 0 ? 110 : 0)
    porCobrar += emitido - cobrado
    return {
      mes, nombre: nombreMes(mes).slice(0, 3), saldoInicial: cierre.reduce((a, c) => a + c.saldoInicial, 0), ingresos, egresos, resultado: ingresos - egresos,
      saldoFinal: cierre.reduce((a, c) => a + c.saldoFinal, 0), emitido, cobrado, pendienteVerificar: PENDIENTES[mes] ?? 0, recaudacion: cobrado / emitido, porCobrar,
    }
  })
}

export type FilaCategoria = { categoria: string; tipo: "ingreso" | "egreso"; monto: number; grupo: GrupoMov }
export function porCategoria(): FilaCategoria[] {
  const mapa = new Map<string, FilaCategoria>()
  for (let mes = 1; mes <= ULTIMO_MES_CERRADO; mes++) {
    for (const c of CUENTAS) for (const m of movimientosDe(c.id, mes)) {
      const clave = `${m.tipo}:${m.categoria}`
      const previo = mapa.get(clave)
      mapa.set(clave, { categoria: m.categoria, tipo: m.tipo, grupo: m.grupo, monto: (previo?.monto ?? 0) + m.monto })
    }
  }
  return [...mapa.values()].sort((a, b) => b.monto - a.monto)
}

/* ---------- Asistente (conciliar noviembre) ---------- */
export const MES_NUEVO = 11
export const PAGOS_POR_VERIFICAR = [
  { recibo: "SIS-000121", fecha: "12/11/2026", abonado: "Jorge Irías", metodo: "Transferencia", monto: 110 },
  { recibo: "SIS-000124", fecha: "15/11/2026", abonado: "Elena Rivera", metodo: "Depósito", monto: 220 },
  { recibo: "SIS-000129", fecha: "18/11/2026", abonado: "María Zelaya", metodo: "Transferencia", monto: 110 },
]
export const ALERTAS_MOVIMIENTOS = [
  { id: 1, fecha: "09/11/2026", concepto: "Compra de materiales (sin categoría)", cuenta: "Caja general", monto: 180, problema: "Sin categoría: no se sabe si es ingreso o egreso", bloquea: true },
  { id: 2, fecha: "14/11/2026", concepto: "Reparación de bomba", cuenta: "Banco Atlántida", monto: 950, problema: "Gasto asignado a una categoría de ingreso", bloquea: true },
  { id: 3, fecha: "16/11/2026", concepto: "Pago de recibo SIS-000117 (anulado)", cuenta: "Caja general", monto: 110, problema: "Anulado: no cuenta en la conciliación", bloquea: false },
]

export const ETIQUETA_ESTADO: Record<EstadoConciliacion, string> = { vigente: "Vigente", reemplazada: "Reemplazada", desactualizada: "Desactualizada" }
export const VARIANTE_ESTADO: Record<EstadoConciliacion, "default" | "secondary" | "destructive"> = { vigente: "default", reemplazada: "secondary", desactualizada: "destructive" }
