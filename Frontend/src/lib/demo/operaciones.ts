import type { MetodoPago, Movimiento, PagoDetalle } from "../modulos/contratos.ts"
import {
  ahoraLocal, aCentavos, aTexto, COSTO_RECONEXION, dos, DIA_VENCIMIENTO, HOY, minFecha, PERIODO_ACTUAL, sumarDias, sumarMeses,
  tipoTarifaDe, UMBRAL_MESES, USUARIO_DEMO, type CargoBase, type EstadoDemo,
} from "./base.ts"
import { morosos, proyectarCargos } from "./vistas.ts"

/*
 * Operaciones de escritura de la demostración (solo desarrollo). Reproducen las reglas de las funciones del diccionario
 * (fn_registrar_pago, sp_anular_pago, sp_pago_verificar, sp_suspender_conexion, sp_reconectar_conexion…) y,
 * como ellas, fallan con una causa legible. Nunca se envían al servidor.
 */

export type Resultado<R> = { estado: EstadoDemo; resultado: R }

const recortar = (texto: string | null | undefined, max: number) => (texto ?? "").trim().slice(0, max)
const exigirMotivo = (motivo: string) => {
  const limpio = recortar(motivo, 200)
  if (!limpio) throw new Error("Escribí el motivo")
  return limpio
}
const siguienteId = (ids: number[], inicio: number) => ids.reduce((a, b) => Math.max(a, b), inicio - 1) + 1
const venceEl = (periodo: string) => `${periodo.slice(0, 8)}${dos(DIA_VENCIMIENTO)}`

function mensualidad(e: EstadoDemo, conexionId: number, periodo: string, cargoId: number): CargoBase {
  const conexion = e.conexiones.find((c) => c.conexionId === conexionId)!
  const abonado = e.abonados.find((a) => a.abonadoId === conexion.abonadoId)!
  const tipo = tipoTarifaDe(conexion, abonado)
  return {
    cargoId, conexionId, conexionCodigo: conexion.codigo, abonadoNombre: abonado.nombre, tipo: "mensualidad", periodo,
    descripcion: null, monto: aTexto(tipo.monto), fechaEmision: minFecha(periodo, HOY), fechaVencimiento: venceEl(periodo),
    tarifaId: tipo.tipoTarifaId, anulado: null,
  }
}

/* ---------- Cargos ---------- */

export function anularCargo(e: EstadoDemo, cargoId: number, motivo: string): Resultado<null> {
  const limpio = exigirMotivo(motivo)
  const cargo = proyectarCargos(e).find((c) => c.cargoId === cargoId)
  if (!cargo) throw new Error("El cargo no existe en esta junta")
  if (cargo.estado === "anulado") throw new Error("El cargo ya está anulado")
  if (aCentavos(cargo.saldo) < aCentavos(cargo.monto)) throw new Error("El cargo tiene pagos aplicados: anulá primero el pago")
  const anulado = { por: USUARIO_DEMO, en: ahoraLocal(), motivo: limpio }
  return { estado: { ...e, cargos: e.cargos.map((c) => (c.cargoId === cargoId ? { ...c, anulado } : c)) }, resultado: null }
}

/** sp_generar_mensualidades: una por conexión activa sin mensualidad del periodo; repetirla no duplica. */
export function generarMensualidades(e: EstadoDemo, periodo: string): Resultado<{ creadas: number }> {
  const primero = `${periodo.slice(0, 7)}-01`
  const existentes = new Set(e.cargos.filter((c) => c.tipo === "mensualidad" && c.periodo === primero && !c.anulado).map((c) => c.conexionId))
  let id = siguienteId(e.cargos.map((c) => c.cargoId), 1001)
  const nuevos = e.conexiones.filter((c) => c.estado === "activa" && !existentes.has(c.conexionId)).map((c) => mensualidad(e, c.conexionId, primero, id++))
  return { estado: { ...e, cargos: [...e.cargos, ...nuevos] }, resultado: { creadas: nuevos.length } }
}

/** sp_generar_cargos_anticipados: de 1 a 24 mensualidades futuras desde el mes actual, saltando las ya emitidas. */
export function generarAnticipados(e: EstadoDemo, conexionId: number, meses: number): Resultado<{ creados: number }> {
  if (!Number.isInteger(meses) || meses < 1 || meses > 24) throw new Error("Los meses anticipados van de 1 a 24")
  const conexion = e.conexiones.find((c) => c.conexionId === conexionId)
  if (!conexion) throw new Error("La conexión no existe en esta junta")
  if (conexion.estado !== "activa") throw new Error("Solo una conexión activa puede generar mensualidades")
  const existentes = new Set(e.cargos.filter((c) => c.conexionId === conexionId && c.tipo === "mensualidad" && !c.anulado).map((c) => c.periodo))
  let id = siguienteId(e.cargos.map((c) => c.cargoId), 1001)
  const nuevos: CargoBase[] = []
  // Crea `meses` mensualidades nuevas desde el mes actual, saltando las que ya existen.
  for (let i = 0; nuevos.length < meses && i < 120; i++) {
    const periodo = sumarMeses(PERIODO_ACTUAL, i)
    if (!existentes.has(periodo)) nuevos.push(mensualidad(e, conexionId, periodo, id++))
  }
  return { estado: { ...e, cargos: [...e.cargos, ...nuevos] }, resultado: { creados: nuevos.length } }
}

/* ---------- Pagos ---------- */

export type EntradaPago = {
  conexionId: number
  monto: string
  metodo: MetodoPago
  referenciaComprobante?: string | null
  fecha?: string
  cuentaId?: number | null
  anticipar?: boolean
  serie?: string
  numeroRecibo?: string | null
  descripcion?: string | null
}

const antiguedad = (a: { periodo: string | null; fechaEmision: string; cargoId: number }, b: typeof a) =>
  (a.periodo ?? a.fechaEmision).localeCompare(b.periodo ?? b.fechaEmision) || a.cargoId - b.cargoId

/** fn_registrar_pago: aplica el monto del más viejo al más nuevo, crea pago, detalle e ingresos en una sola operación. */
export function registrarPago(e: EstadoDemo, entrada: EntradaPago): Resultado<PagoDetalle> {
  if (!/^\d+(\.\d{1,2})?$/.test(entrada.monto)) throw new Error("El monto no es válido")
  const [enteros, decimales = ""] = entrada.monto.split(".")
  const monto = aCentavos(`${enteros}.${decimales.padEnd(2, "0")}`)
  if (monto <= 0) throw new Error("El monto debe ser mayor que cero")
  const conexion = e.conexiones.find((c) => c.conexionId === entrada.conexionId)
  if (!conexion) throw new Error("La conexión no existe en esta junta")
  const referencia = recortar(entrada.referenciaComprobante, 60) || null
  if (entrada.metodo !== "efectivo" && !referencia) throw new Error("Este método de pago exige la referencia del comprobante")
  const fecha = entrada.fecha ?? HOY
  if (fecha > HOY) throw new Error("La fecha del pago no puede ser futura")
  const cuenta = entrada.cuentaId
    ? e.cuentas.find((c) => c.cuentaId === entrada.cuentaId)
    : e.cuentas.find((c) => c.estado === "activo" && (entrada.metodo === "efectivo" ? c.tipo === "caja" : c.tipo !== "caja"))
  if (!cuenta || cuenta.estado !== "activo") throw new Error("La cuenta de destino no existe o está inactiva")

  const cargos = proyectarCargos(e)
  const pendientes = cargos
    .filter((c) => c.conexionId === conexion.conexionId && c.estado !== "anulado" && aCentavos(c.saldo) > 0)
    .sort(antiguedad)
  if (conexion.estado === "cancelada" && (pendientes.length === 0 || entrada.anticipar)) {
    throw new Error("Una conexión cancelada solo recibe pagos si tiene deuda, y nunca anticipados")
  }

  let resto = monto
  const aplicaciones: { cargoId: number; centavos: number }[] = []
  for (const cargo of pendientes) {
    if (resto <= 0) break
    const aplica = Math.min(resto, aCentavos(cargo.saldo))
    aplicaciones.push({ cargoId: cargo.cargoId, centavos: aplica })
    resto -= aplica
  }
  const creados: CargoBase[] = []
  if (resto > 0) {
    if (!entrada.anticipar) throw new Error("El monto excede la deuda de la conexión: reducí el monto o marcá el pago de mensualidades anticipadas")
    const periodos = e.cargos.filter((c) => c.conexionId === conexion.conexionId && c.tipo === "mensualidad" && !c.anulado).map((c) => c.periodo!)
    const ultimo = periodos.sort().at(-1)
    let periodo = ultimo && sumarMeses(ultimo, 1) > PERIODO_ACTUAL ? sumarMeses(ultimo, 1) : PERIODO_ACTUAL
    let id = siguienteId(e.cargos.map((c) => c.cargoId), 1001)
    for (let i = 0; i < 24 && resto > 0; i++) {
      const nuevo = mensualidad(e, conexion.conexionId, periodo, id++)
      creados.push(nuevo)
      const aplica = Math.min(resto, aCentavos(nuevo.monto))
      aplicaciones.push({ cargoId: nuevo.cargoId, centavos: aplica })
      resto -= aplica
      periodo = sumarMeses(periodo, 1)
    }
    if (resto > 0) throw new Error("El monto excede el máximo de 24 mensualidades anticipadas")
  }

  const serie = recortar(entrada.serie, 10) || "SIS"
  const numeroRecibo = recortar(entrada.numeroRecibo, 30) || `${serie}-${String(e.pagos.filter((p) => p.serie === serie).length + 1).padStart(6, "0")}`
  if (e.pagos.some((p) => p.numeroRecibo === numeroRecibo)) throw new Error("Ese número de recibo ya existe")
  const todos = [...cargos, ...creados.map((c) => ({ ...c, saldo: c.monto, estado: "pendiente" as const }))]
  const pagoId = siguienteId(e.pagos.map((p) => p.pagoId), 5001)
  const pago: PagoDetalle = {
    pagoId, conexionId: conexion.conexionId, conexionCodigo: conexion.codigo,
    abonadoNombre: e.abonados.find((a) => a.abonadoId === conexion.abonadoId)!.nombre, numeroRecibo, serie, fechaPago: fecha,
    total: aTexto(monto), metodo: entrada.metodo, referenciaComprobante: referencia, estado: "registrado",
    estadoVerificacion: entrada.metodo === "efectivo" ? "no_requerida" : "pendiente", cuentaId: cuenta.cuentaId,
    descripcion: recortar(entrada.descripcion, 200) || null, usuarioId: USUARIO_DEMO, fechaRegistro: ahoraLocal(),
    verificadoPor: null, verificadoEn: null, anulado: null,
    detalle: aplicaciones.map((a) => {
      const cargo = todos.find((c) => c.cargoId === a.cargoId)!
      return {
        cargoId: a.cargoId, tipo: cargo.tipo, periodo: cargo.periodo, montoAplicado: aTexto(a.centavos),
        descripcion: cargo.periodo ? `Mensualidad ${cargo.periodo.slice(0, 7)}` : (cargo.descripcion ?? cargo.tipo),
      }
    }),
  }

  const porCategoria = new Map<number, number>()
  for (const linea of pago.detalle) {
    const categoriaId = e.mapeo.find((m) => m.tipoCargo === linea.tipo)!.categoriaId
    porCategoria.set(categoriaId, (porCategoria.get(categoriaId) ?? 0) + aCentavos(linea.montoAplicado))
  }
  let movimientoId = siguienteId(e.movimientos.map((m) => m.movimientoId), 9001)
  const ingresos: Movimiento[] = [...porCategoria].map(([categoriaId, centavos]) => {
    const categoria = e.categorias.find((c) => c.categoriaId === categoriaId)!
    return {
      movimientoId: movimientoId++, fecha, pagoId, categoriaId, categoria: categoria.nombre, tipoMovimiento: categoria.tipo,
      cuentaId: cuenta.cuentaId, cuentaAlias: cuenta.alias, banco: cuenta.banco, tipoCuenta: cuenta.tipo, monto: aTexto(centavos),
      descripcion: `Pago ${numeroRecibo} · ${conexion.codigo}`, comprobanteRef: referencia, estado: "registrado",
      usuarioId: USUARIO_DEMO, fechaRegistro: ahoraLocal(), anulado: null,
    }
  })
  return { estado: { ...e, cargos: [...e.cargos, ...creados], pagos: [...e.pagos, pago], movimientos: [...e.movimientos, ...ingresos] }, resultado: pago }
}

/** sp_anular_pago: anula el pago y sus movimientos; sus cargos vuelven a mostrar el saldo. */
export function anularPago(e: EstadoDemo, pagoId: number, motivo: string): Resultado<null> {
  const limpio = exigirMotivo(motivo)
  const pago = e.pagos.find((p) => p.pagoId === pagoId)
  if (!pago) throw new Error("El pago no existe en esta junta")
  if (pago.estado === "anulado") throw new Error("El pago ya está anulado")
  const anulado = { por: USUARIO_DEMO, en: ahoraLocal(), motivo: limpio }
  return {
    estado: {
      ...e,
      pagos: e.pagos.map((p) => (p.pagoId === pagoId ? { ...p, estado: "anulado", anulado } : p)),
      movimientos: e.movimientos.map((m) => (m.pagoId === pagoId && m.estado === "registrado" ? { ...m, estado: "anulado", anulado } : m)),
    },
    resultado: null,
  }
}

/** sp_pago_verificar: solo pagos registrados que están pendientes de verificar. */
export function verificarPago(e: EstadoDemo, pagoId: number, aprobado: boolean): Resultado<null> {
  const pago = e.pagos.find((p) => p.pagoId === pagoId)
  if (!pago) throw new Error("El pago no existe en esta junta")
  if (pago.estado !== "registrado" || pago.estadoVerificacion !== "pendiente") throw new Error("El pago no está pendiente de verificar")
  const cambio = { estadoVerificacion: aprobado ? "verificado" : "rechazado", verificadoPor: USUARIO_DEMO, verificadoEn: ahoraLocal() } as const
  return { estado: { ...e, pagos: e.pagos.map((p) => (p.pagoId === pagoId ? { ...p, ...cambio } : p)) }, resultado: null }
}

/* ---------- Suspensiones ---------- */

/** sp_suspender_conexion: exige que los meses adeudados alcancen el umbral de la junta, salvo que se fuerce. */
export function suspender(e: EstadoDemo, conexionId: number, motivo: string | null, forzar: boolean): Resultado<{ suspensionId: number }> {
  const conexion = e.conexiones.find((c) => c.conexionId === conexionId)
  if (!conexion) throw new Error("La conexión no existe en esta junta")
  if (conexion.estado !== "activa") throw new Error("Solo se puede suspender una conexión activa")
  const meses = morosos(e).find((m) => m.conexionId === conexionId)?.mesesAdeudados ?? 0
  if (meses < UMBRAL_MESES && !forzar) {
    throw new Error(`La conexión debe ${meses} mes(es) y el umbral es de ${UMBRAL_MESES}: usá «Forzar suspensión» si corresponde`)
  }
  const suspensionId = siguienteId(e.suspensiones.map((s) => s.suspensionId), 1)
  return {
    estado: {
      ...e,
      conexiones: e.conexiones.map((c) => (c.conexionId === conexionId ? { ...c, estado: "suspendida" } : c)),
      suspensiones: [...e.suspensiones, {
        suspensionId, conexionId, conexionCodigo: conexion.codigo, fechaSuspension: HOY,
        motivo: recortar(motivo, 200) || `Mora de ${meses} meses`, mesesAdeudados: meses, fechaReconexion: null,
        usuarioId: USUARIO_DEMO, usuarioReconexionId: null, cargoReconexionId: null,
      }],
    },
    resultado: { suspensionId },
  }
}

export type ResultadoReconexion = {
  reconectada: boolean
  mensualidadesAdeudadas: number
  deudaMensualidades: string
  cargoReconexionId: number | null
  saldoReconexion: string
}

/** sp_reconectar_conexion: crea una sola vez el cargo de reconexión y reconecta solo si no hay mora ni saldo de reconexión. */
export function reconectar(e: EstadoDemo, conexionId: number): Resultado<ResultadoReconexion> {
  const conexion = e.conexiones.find((c) => c.conexionId === conexionId)
  if (!conexion) throw new Error("La conexión no existe en esta junta")
  if (conexion.estado !== "suspendida") throw new Error("Solo se puede reconectar una conexión suspendida")
  const abierta = e.suspensiones.find((s) => s.conexionId === conexionId && s.fechaReconexion === null)
  if (!abierta) throw new Error("La conexión no tiene una suspensión abierta")
  let cargos = e.cargos
  let cargoId = abierta.cargoReconexionId
  if (cargoId === null && COSTO_RECONEXION > 0) {
    cargoId = siguienteId(e.cargos.map((c) => c.cargoId), 1001)
    cargos = [...cargos, {
      cargoId, conexionId, conexionCodigo: conexion.codigo, abonadoNombre: e.abonados.find((a) => a.abonadoId === conexion.abonadoId)!.nombre,
      tipo: "reconexion", periodo: null, descripcion: "Cargo por reconexión del servicio", monto: aTexto(COSTO_RECONEXION),
      fechaEmision: HOY, fechaVencimiento: sumarDias(HOY, 15), tarifaId: null, anulado: null,
    }]
  }
  const parcial: EstadoDemo = { ...e, cargos }
  const moroso = morosos(parcial).find((m) => m.conexionId === conexionId)
  const deudaMensualidades = moroso?.deudaMensualidades ?? "0.00"
  const mensualidadesAdeudadas = moroso?.mesesAdeudados ?? 0
  const saldoReconexion = cargoId === null ? "0.00" : proyectarCargos(parcial).find((c) => c.cargoId === cargoId)!.saldo
  const reconectada = mensualidadesAdeudadas === 0 && aCentavos(saldoReconexion) === 0
  return {
    estado: {
      ...parcial,
      conexiones: e.conexiones.map((c) => (c.conexionId === conexionId && reconectada ? { ...c, estado: "activa" } : c)),
      suspensiones: e.suspensiones.map((s) => (s.suspensionId === abierta.suspensionId
        ? { ...s, cargoReconexionId: cargoId, ...(reconectada ? { fechaReconexion: HOY, usuarioReconexionId: USUARIO_DEMO } : {}) }
        : s)),
    },
    resultado: { reconectada, mensualidadesAdeudadas, deudaMensualidades, cargoReconexionId: cargoId, saldoReconexion },
  }
}
