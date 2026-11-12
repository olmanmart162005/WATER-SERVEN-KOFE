import type {
  Categoria, Interrupcion, Mantenimiento, MetodoPago, Movimiento, PagoDetalle, SaldoBancario, Suspension, TipoCargo,
} from "../modulos/contratos.ts"
import {
  ABONADOS, aCentavos, aTexto, CALLES, CONEXIONES, COSTO_PEGUE, dos, DIA_VENCIMIENTO, finDeMes, HOY, instanteLocal, minFecha,
  PERIODOS, SECTORES, sumarDias, tipoTarifaDe, USUARIO_DEMO, type CargoBase, type ConexionDemo, type CuentaBase, type EstadoDemo,
} from "./base.ts"
import { saldoCuentaA } from "./vistas.ts"

const CUENTAS: CuentaBase[] = [
  { cuentaId: 1, banco: null, numeroCuenta: null, tipo: "caja", alias: "Caja general", estado: "activo", saldoInicial: "1500.00" },
  { cuentaId: 2, banco: "Banco Demo", numeroCuenta: "200012345678", tipo: "ahorro", alias: "Cuenta de ahorro", estado: "activo", saldoInicial: "25000.00" },
]
const CATEGORIAS: Categoria[] = [
  { categoriaId: 1, nombre: "Mensualidades", tipo: "ingreso", estado: "activo" },
  { categoriaId: 2, nombre: "Reconexiones", tipo: "ingreso", estado: "activo" },
  { categoriaId: 3, nombre: "Conexiones nuevas (pegue)", tipo: "ingreso", estado: "activo" },
  { categoriaId: 4, nombre: "Multas", tipo: "ingreso", estado: "activo" },
  { categoriaId: 5, nombre: "Energía eléctrica", tipo: "egreso", estado: "activo" },
  { categoriaId: 6, nombre: "Cloro y químicos", tipo: "egreso", estado: "activo" },
  { categoriaId: 7, nombre: "Reparaciones y materiales", tipo: "egreso", estado: "activo" },
  { categoriaId: 8, nombre: "Salarios", tipo: "egreso", estado: "activo" },
  { categoriaId: 9, nombre: "Gastos administrativos", tipo: "egreso", estado: "activo" },
]
const MAPEO: { tipoCargo: TipoCargo; categoriaId: number }[] = [
  { tipoCargo: "mensualidad", categoriaId: 1 },
  { tipoCargo: "reconexion", categoriaId: 2 },
  { tipoCargo: "pegue", categoriaId: 3 },
  { tipoCargo: "multa", categoriaId: 4 },
]

const metodoDe = (c: ConexionDemo): MetodoPago => (c.conexionId === 6 ? "transferencia" : c.conexionId === 8 ? "deposito" : "efectivo")

type PlanPago = {
  conexionId: number; fecha: string; metodo: MetodoPago; total: number
  lineas: { cargoId: number; centavos: number }[]; anulado?: string; pendiente?: boolean
}

/** Construye el estado inicial de la demostración: coherente entre cargos, pagos, movimientos y saldos. */
export function crearSemilla(): EstadoDemo {
  const abonado = (id: number) => ABONADOS.find((a) => a.abonadoId === id)!
  const cargos: CargoBase[] = []
  let siguienteCargo = 1001
  const nuevoCargo = (c: ConexionDemo, datos: Omit<CargoBase, "cargoId" | "conexionId" | "conexionCodigo" | "abonadoNombre" | "anulado">) => {
    const cargo: CargoBase = {
      cargoId: siguienteCargo++, conexionId: c.conexionId, conexionCodigo: c.codigo,
      abonadoNombre: abonado(c.abonadoId).nombre, anulado: null, ...datos,
    }
    cargos.push(cargo)
    return cargo
  }

  const planes: PlanPago[] = []
  for (const c of CONEXIONES) {
    if (c.estado === "solicitada") {
      nuevoCargo(c, {
        tipo: "pegue", periodo: null, descripcion: "Derecho de conexión (pegue)", monto: aTexto(COSTO_PEGUE),
        fechaEmision: c.fechaSolicitud, fechaVencimiento: sumarDias(c.fechaSolicitud, 15), tarifaId: null,
      })
    }
    if (c.estado !== "activa" && c.estado !== "suspendida") continue
    const tipo = tipoTarifaDe(c, abonado(c.abonadoId))
    const periodos = PERIODOS.filter((p) => p >= `${c.fechaAlta!.slice(0, 7)}-01`)
    const corte = periodos.length - c.atraso
    periodos.forEach((periodo, i) => {
      const cargo = nuevoCargo(c, {
        tipo: "mensualidad", periodo, descripcion: null, monto: aTexto(tipo.monto), fechaEmision: periodo,
        fechaVencimiento: `${periodo.slice(0, 8)}${dos(DIA_VENCIMIENTO)}`, tarifaId: tipo.tipoTarifaId,
      })
      const fecha = minFecha(HOY, `${periodo.slice(0, 8)}${dos(5 + (c.conexionId % 7))}`)
      if (i < corte) {
        planes.push({
          conexionId: c.conexionId, fecha, metodo: metodoDe(c), total: tipo.monto,
          lineas: [{ cargoId: cargo.cargoId, centavos: tipo.monto }], pendiente: metodoDe(c) !== "efectivo" && i === corte - 1,
        })
      } else if (c.parcial && i === corte) {
        planes.push({ conexionId: c.conexionId, fecha, metodo: "efectivo", total: 5000, lineas: [{ cargoId: cargo.cargoId, centavos: 5000 }] })
      }
    })
  }
  const marta = CONEXIONES.find((c) => c.conexionId === 2)!
  nuevoCargo(marta, {
    tipo: "multa", periodo: null, descripcion: "Multa por inasistencia a asamblea", monto: "50.00",
    fechaEmision: sumarDias(HOY, -40), fechaVencimiento: sumarDias(HOY, -25), tarifaId: null,
  })
  const base = planes.filter((p) => p.conexionId === 1)[3]
  if (base) planes.push({ ...base, pendiente: false, anulado: "Monto digitado por error" })

  planes.sort((a, b) => a.fecha.localeCompare(b.fecha) || a.conexionId - b.conexionId)
  const pagos: PagoDetalle[] = planes.map((p, i) => {
    const c = CONEXIONES.find((x) => x.conexionId === p.conexionId)!
    const pagoId = 5001 + i
    const efectivo = p.metodo === "efectivo"
    const verificado = !efectivo && !p.pendiente && !p.anulado
    return {
      pagoId, conexionId: c.conexionId, conexionCodigo: c.codigo, abonadoNombre: abonado(c.abonadoId).nombre,
      numeroRecibo: `SIS-${String(i + 1).padStart(6, "0")}`, serie: "SIS", fechaPago: p.fecha, total: aTexto(p.total), metodo: p.metodo,
      referenciaComprobante: efectivo ? null : `${p.metodo === "deposito" ? "DEP" : "TRX"}-${pagoId}`,
      estado: p.anulado ? "anulado" : "registrado",
      estadoVerificacion: efectivo ? "no_requerida" : p.pendiente ? "pendiente" : "verificado",
      cuentaId: efectivo ? 1 : 2, descripcion: null, usuarioId: USUARIO_DEMO, fechaRegistro: instanteLocal(p.fecha),
      verificadoPor: verificado ? USUARIO_DEMO : null, verificadoEn: verificado ? instanteLocal(sumarDias(p.fecha, 1), "10:00:00") : null,
      anulado: p.anulado ? { por: USUARIO_DEMO, en: instanteLocal(p.fecha, "15:30:00"), motivo: p.anulado } : null,
      detalle: p.lineas.map((l) => {
        const cargo = cargos.find((x) => x.cargoId === l.cargoId)!
        return {
          cargoId: l.cargoId, tipo: cargo.tipo, periodo: cargo.periodo, montoAplicado: aTexto(l.centavos),
          descripcion: cargo.periodo ? `Mensualidad ${cargo.periodo.slice(0, 7)}` : (cargo.descripcion ?? cargo.tipo),
        }
      }),
    }
  })

  /* Movimientos: un ingreso por concepto de cada pago y los gastos de la junta. */
  type Pendiente = { movimiento: Omit<Movimiento, "movimientoId">; clave?: string }
  const categoria = (id: number) => CATEGORIAS.find((c) => c.categoriaId === id)!
  const cuenta = (id: number) => CUENTAS.find((c) => c.cuentaId === id)!
  const armar = (d: {
    fecha: string; pagoId: number | null; categoriaId: number; cuentaId: number; centavos: number; descripcion: string
    comprobanteRef: string | null; anulado: Movimiento["anulado"]
  }): Omit<Movimiento, "movimientoId"> => ({
    fecha: d.fecha, pagoId: d.pagoId, categoriaId: d.categoriaId, categoria: categoria(d.categoriaId).nombre,
    tipoMovimiento: categoria(d.categoriaId).tipo, cuentaId: d.cuentaId, cuentaAlias: cuenta(d.cuentaId).alias,
    banco: cuenta(d.cuentaId).banco, tipoCuenta: cuenta(d.cuentaId).tipo, monto: aTexto(d.centavos), descripcion: d.descripcion,
    comprobanteRef: d.comprobanteRef, estado: d.anulado ? "anulado" : "registrado", usuarioId: USUARIO_DEMO,
    fechaRegistro: instanteLocal(d.fecha, "11:00:00"), anulado: d.anulado,
  })
  const pendientes: Pendiente[] = []
  for (const pago of pagos) {
    const porCategoria = new Map<number, number>()
    for (const linea of pago.detalle) {
      const id = MAPEO.find((m) => m.tipoCargo === linea.tipo)!.categoriaId
      porCategoria.set(id, (porCategoria.get(id) ?? 0) + aCentavos(linea.montoAplicado))
    }
    for (const [categoriaId, centavos] of porCategoria) {
      pendientes.push({
        movimiento: armar({
          fecha: pago.fechaPago, pagoId: pago.pagoId, categoriaId, cuentaId: pago.cuentaId!, centavos,
          descripcion: `Pago ${pago.numeroRecibo} · ${pago.conexionCodigo}`, comprobanteRef: pago.referenciaComprobante, anulado: pago.anulado,
        }),
      })
    }
  }
  let facturas = 1000
  const gasto = (fecha: string, categoriaId: number, cuentaId: number, centavos: number, descripcion: string, clave?: string) => {
    if (fecha > HOY) return
    pendientes.push({
      clave,
      movimiento: armar({ fecha, pagoId: null, categoriaId, cuentaId, centavos, descripcion, comprobanteRef: `FAC-${++facturas}`, anulado: null }),
    })
  }
  PERIODOS.forEach((periodo, i) => {
    const dia = (d: number) => `${periodo.slice(0, 8)}${dos(d)}`
    gasto(dia(8), 6, 2, 6000 + (i % 3) * 500, "Compra de cloro y químicos")
    gasto(dia(12), 5, 2, 22000 + ((i * 350) % 2500), "Energía eléctrica de la bomba")
    gasto(dia(28), 8, 2, 30000, "Salario del fontanero")
  })
  gasto(sumarDias(HOY, -2), 7, 2, 45000, "Limpieza del tanque de distribución", "limpieza")
  gasto(sumarDias(HOY, -38), 7, 1, 32000, "Reparación de fuga en Calle Principal", "fuga")
  pendientes.sort((a, b) => a.movimiento.fecha.localeCompare(b.movimiento.fecha) || (a.movimiento.pagoId ? 0 : 1) - (b.movimiento.pagoId ? 0 : 1))
  const claves = new Map<string, number>()
  const movimientos: Movimiento[] = pendientes.map((p, i) => {
    if (p.clave) claves.set(p.clave, 9001 + i)
    return { movimientoId: 9001 + i, ...p.movimiento }
  })

  /* Saldos de corte al fin de cada mes cerrado; junio del ahorro trae una diferencia para mostrar la conciliación. */
  const saldos: SaldoBancario[] = []
  PERIODOS.slice(0, 9).forEach((periodo, i) => {
    for (const c of CUENTAS) {
      const diferencia = c.cuentaId === 2 && i === 4 ? 2500 : 0
      saldos.push({
        saldoId: saldos.length + 1, cuentaId: c.cuentaId, cuentaAlias: c.alias, fechaCorte: finDeMes(periodo),
        saldo: aTexto(saldoCuentaA(c.saldoInicial, c.cuentaId, movimientos, finDeMes(periodo)) + diferencia), usuarioId: USUARIO_DEMO,
      })
    }
  })

  const dolores = CONEXIONES.find((c) => c.conexionId === 3)!
  const suspensiones: Suspension[] = [{
    suspensionId: 1, conexionId: dolores.conexionId, conexionCodigo: dolores.codigo, fechaSuspension: sumarDias(HOY, -20),
    motivo: "Mora de 3 meses", mesesAdeudados: 3, fechaReconexion: null, usuarioId: USUARIO_DEMO,
    usuarioReconexionId: null, cargoReconexionId: null,
  }]

  const calle = (id: number) => CALLES.find((c) => c.calleId === id)!
  const sector = (id: number) => SECTORES.find((s) => s.sectorId === id)!
  const interrupcion = (
    id: number, calleId: number, motivo: string, programada: boolean, inicio: [string, string], fin: [string, string] | null,
    notificada: boolean, medio: string | null,
  ): Interrupcion => ({
    interrupcionId: id, calleId, calleNombre: calle(calleId).nombre, sectorId: calle(calleId).sectorId,
    sectorNombre: sector(calle(calleId).sectorId).nombre, motivo, programada, fechaInicio: instanteLocal(inicio[0], inicio[1]),
    fechaFin: fin ? instanteLocal(fin[0], fin[1]) : null, notificada, medioNotificacion: medio, usuarioId: USUARIO_DEMO,
  })
  const interrupciones: Interrupcion[] = [
    interrupcion(1, 3, "Reparación programada de tubería principal", true, [sumarDias(HOY, -20), "08:00:00"], [sumarDias(HOY, -20), "14:00:00"], true, "Altavoz y WhatsApp"),
    interrupcion(2, 5, "Rotura de tubería por obras viales", false, [sumarDias(HOY, -9), "10:30:00"], [sumarDias(HOY, -9), "17:45:00"], false, null),
    interrupcion(3, 1, "Limpieza del tanque de distribución", true, [sumarDias(HOY, -2), "06:00:00"], [sumarDias(HOY, -2), "11:00:00"], true, "Perifoneo"),
    interrupcion(4, 4, "Cambio de válvula programado", true, [sumarDias(HOY, 3), "07:00:00"], null, false, null),
  ]
  const mantenimiento = (
    id: number, sectorId: number | null, titulo: string, tipo: Mantenimiento["tipo"], reporte: string, resolucion: string | null,
    estado: Mantenimiento["estado"], costo: number, responsable: string | null, movimientoId: number | null, tieneFoto = false,
  ): Mantenimiento => ({
    mantenimientoId: id, sectorId, sectorNombre: sectorId ? sector(sectorId).nombre : null, movimientoId, titulo, descripcion: null,
    tipo, fechaReporte: reporte, fechaResolucion: resolucion, estado, costo: aTexto(costo), responsable, tieneFoto, usuarioId: USUARIO_DEMO,
  })
  const mantenimientos: Mantenimiento[] = [
    mantenimiento(1, 1, "Limpieza del tanque de distribución", "preventivo", sumarDias(HOY, -12), sumarDias(HOY, -2), "resuelto", 45000, "Cuadrilla municipal", claves.get("limpieza") ?? null),
    mantenimiento(2, 2, "Cambio de válvula en Calle El Mirador", "correctivo", sumarDias(HOY, -6), null, "en_proceso", 0, "Fontanero Mario Cruz", null),
    mantenimiento(3, 1, "Reparación de fuga en Calle Principal", "correctivo", sumarDias(HOY, -40), sumarDias(HOY, -38), "resuelto", 32000, "Fontanero Mario Cruz", claves.get("fuga") ?? null, true),
    mantenimiento(4, null, "Revisión de la bomba del pozo", "preventivo", sumarDias(HOY, -1), null, "pendiente", 0, null, null),
    mantenimiento(5, 3, "Inspección de la red del Sector Los Pinos", "preventivo", sumarDias(HOY, -30), null, "cancelado", 0, null, null),
  ]

  return {
    abonados: ABONADOS, conexiones: CONEXIONES, cuentas: CUENTAS, categorias: CATEGORIAS, mapeo: MAPEO,
    cargos, pagos, movimientos, saldos, suspensiones, interrupciones, mantenimientos,
  }
}
