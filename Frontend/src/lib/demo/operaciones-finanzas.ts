import type { Categoria, TipoCargo } from "../modulos/contratos.ts"
import { ahoraLocal, aCentavos, aTexto, HOY, USUARIO_DEMO, type CuentaBase, type EstadoDemo } from "./base.ts"
import type { Resultado } from "./operaciones.ts"

/*
 * Escrituras de Finanzas en la demostración (solo desarrollo). Reglas del diccionario:
 * cuentas (cuentas_bancarias_check), gastos solo con categoría de egreso, un saldo por cuenta y fecha,
 * categorías y mapeo globales (sin junta_id), sin borrado físico. Nunca se envían al servidor.
 */

const recortar = (texto: string | null | undefined, max: number) => (texto ?? "").trim().slice(0, max)
const siguiente = (ids: number[]) => ids.reduce((a, b) => Math.max(a, b), 0) + 1
const importe = (texto: string, permitirNegativo = false) => {
  if (!(permitirNegativo ? /^-?\d{1,11}(\.\d{1,2})?$/ : /^\d{1,11}(\.\d{1,2})?$/).test(texto)) throw new Error("El importe no es válido: usá hasta dos decimales")
  const [enteros, decimales = ""] = texto.split(".")
  return aCentavos(`${enteros}.${decimales.padEnd(2, "0")}`)
}

/* ---------- Cuentas ---------- */

export type EntradaCuenta = { tipo: CuentaBase["tipo"]; banco: string; numeroCuenta: string; alias: string; saldoInicial?: string }

function validarCuenta(d: EntradaCuenta) {
  const banco = recortar(d.banco, 80) || null
  const numeroCuenta = recortar(d.numeroCuenta, 30) || null
  if (d.tipo !== "caja" && (!banco || !numeroCuenta)) throw new Error("Una cuenta que no es caja requiere banco y número de cuenta")
  return { banco: d.tipo === "caja" ? null : banco, numeroCuenta: d.tipo === "caja" ? null : numeroCuenta, alias: recortar(d.alias, 60) || null }
}

export function crearCuenta(e: EstadoDemo, d: EntradaCuenta): Resultado<null> {
  const datos = validarCuenta(d)
  const saldoInicial = aTexto(importe(d.saldoInicial?.trim() || "0.00"))
  const cuenta: CuentaBase = { cuentaId: siguiente(e.cuentas.map((c) => c.cuentaId)), tipo: d.tipo, ...datos, estado: "activo", saldoInicial }
  return { estado: { ...e, cuentas: [...e.cuentas, cuenta] }, resultado: null }
}

/** El saldo inicial no se edita: es el punto de partida de todo el libro. */
export function editarCuenta(e: EstadoDemo, cuentaId: number, d: EntradaCuenta): Resultado<null> {
  const actual = e.cuentas.find((c) => c.cuentaId === cuentaId)
  if (!actual) throw new Error("La cuenta no existe en esta junta")
  const datos = validarCuenta({ ...d, tipo: actual.tipo })
  return {
    estado: {
      ...e,
      cuentas: e.cuentas.map((c) => (c.cuentaId === cuentaId ? { ...c, ...datos } : c)),
      // El libro conserva copia del alias y banco para mostrarlos: se mantienen al día.
      movimientos: e.movimientos.map((m) => (m.cuentaId === cuentaId ? { ...m, cuentaAlias: datos.alias, banco: datos.banco } : m)),
      saldos: e.saldos.map((s) => (s.cuentaId === cuentaId ? { ...s, cuentaAlias: datos.alias } : s)),
    },
    resultado: null,
  }
}

export function estadoCuenta(e: EstadoDemo, cuentaId: number, activa: boolean): Resultado<null> {
  if (!e.cuentas.some((c) => c.cuentaId === cuentaId)) throw new Error("La cuenta no existe en esta junta")
  return { estado: { ...e, cuentas: e.cuentas.map((c) => (c.cuentaId === cuentaId ? { ...c, estado: activa ? "activo" : "inactivo" } : c)) }, resultado: null }
}

/* ---------- Libro de movimientos ---------- */

export type EntradaGasto = { categoriaId: number; cuentaId: number; fecha?: string; monto: string; descripcion: string; comprobanteRef?: string }

/** Los ingresos nacen de los pagos: aquí solo se registran gastos. */
export function registrarGasto(e: EstadoDemo, d: EntradaGasto): Resultado<null> {
  const categoria = e.categorias.find((c) => c.categoriaId === d.categoriaId)
  if (!categoria || categoria.estado !== "activo") throw new Error("La categoría no existe o está inactiva")
  if (categoria.tipo !== "egreso") throw new Error("Solo se registran gastos con una categoría de egreso: los ingresos nacen de los pagos")
  const cuenta = e.cuentas.find((c) => c.cuentaId === d.cuentaId)
  if (!cuenta || cuenta.estado !== "activo") throw new Error("La cuenta no existe o está inactiva")
  const monto = importe(d.monto)
  if (monto <= 0) throw new Error("El monto debe ser mayor que cero")
  const fecha = d.fecha || HOY
  if (fecha > HOY) throw new Error("La fecha del gasto no puede ser futura")
  const descripcion = recortar(d.descripcion, 250)
  if (!descripcion) throw new Error("Escribí la descripción del gasto")
  return {
    estado: {
      ...e,
      movimientos: [...e.movimientos, {
        movimientoId: siguiente(e.movimientos.map((m) => m.movimientoId)), fecha, pagoId: null, categoriaId: categoria.categoriaId,
        categoria: categoria.nombre, tipoMovimiento: "egreso", cuentaId: cuenta.cuentaId, cuentaAlias: cuenta.alias, banco: cuenta.banco,
        tipoCuenta: cuenta.tipo, monto: aTexto(monto), descripcion, comprobanteRef: recortar(d.comprobanteRef, 60) || null, estado: "registrado",
        usuarioId: USUARIO_DEMO, fechaRegistro: ahoraLocal(), anulado: null,
      }],
    },
    resultado: null,
  }
}

export function anularMovimiento(e: EstadoDemo, movimientoId: number, motivo: string): Resultado<null> {
  const limpio = recortar(motivo, 200)
  if (!limpio) throw new Error("Escribí el motivo")
  const movimiento = e.movimientos.find((m) => m.movimientoId === movimientoId)
  if (!movimiento) throw new Error("El movimiento no existe en esta junta")
  if (movimiento.estado === "anulado") throw new Error("El movimiento ya está anulado")
  if (movimiento.pagoId !== null) throw new Error("Este ingreso nace de un pago: para anularlo, anulá el pago en Cobros")
  const anulado = { por: USUARIO_DEMO, en: ahoraLocal(), motivo: limpio }
  return { estado: { ...e, movimientos: e.movimientos.map((m) => (m.movimientoId === movimientoId ? { ...m, estado: "anulado", anulado } : m)) }, resultado: null }
}

/* ---------- Saldos de corte ---------- */

export function registrarSaldo(e: EstadoDemo, d: { cuentaId: number; fechaCorte: string; saldo: string }): Resultado<null> {
  const cuenta = e.cuentas.find((c) => c.cuentaId === d.cuentaId)
  if (!cuenta) throw new Error("La cuenta no existe en esta junta")
  if (!d.fechaCorte || d.fechaCorte > HOY) throw new Error("La fecha de corte no puede ser futura")
  if (e.saldos.some((s) => s.cuentaId === d.cuentaId && s.fechaCorte === d.fechaCorte)) throw new Error("Ya existe un saldo registrado para esa cuenta y fecha")
  const saldo = importe(d.saldo.trim(), true)
  return {
    estado: {
      ...e,
      saldos: [...e.saldos, { saldoId: siguiente(e.saldos.map((s) => s.saldoId)), cuentaId: cuenta.cuentaId, cuentaAlias: cuenta.alias, fechaCorte: d.fechaCorte, saldo: aTexto(saldo), usuarioId: USUARIO_DEMO }],
    },
    resultado: null,
  }
}

/* ---------- Categorías y mapeo (globales: solo el superadmin las edita) ---------- */

const mismaClave = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

export function crearCategoria(e: EstadoDemo, d: { nombre: string; tipo: Categoria["tipo"] }): Resultado<null> {
  const nombre = recortar(d.nombre, 80)
  if (!nombre) throw new Error("Escribí el nombre de la categoría")
  if (e.categorias.some((c) => c.tipo === d.tipo && mismaClave(c.nombre, nombre))) throw new Error("Ya existe una categoría con ese nombre y tipo")
  return { estado: { ...e, categorias: [...e.categorias, { categoriaId: siguiente(e.categorias.map((c) => c.categoriaId)), nombre, tipo: d.tipo, estado: "activo" }] }, resultado: null }
}

export function editarCategoria(e: EstadoDemo, categoriaId: number, nombre: string): Resultado<null> {
  const limpio = recortar(nombre, 80)
  if (!limpio) throw new Error("Escribí el nombre de la categoría")
  const actual = e.categorias.find((c) => c.categoriaId === categoriaId)
  if (!actual) throw new Error("La categoría no existe")
  if (e.categorias.some((c) => c.categoriaId !== categoriaId && c.tipo === actual.tipo && mismaClave(c.nombre, limpio))) throw new Error("Ya existe una categoría con ese nombre y tipo")
  return {
    estado: {
      ...e,
      categorias: e.categorias.map((c) => (c.categoriaId === categoriaId ? { ...c, nombre: limpio } : c)),
      movimientos: e.movimientos.map((m) => (m.categoriaId === categoriaId ? { ...m, categoria: limpio } : m)),
    },
    resultado: null,
  }
}

export function estadoCategoria(e: EstadoDemo, categoriaId: number, activa: boolean): Resultado<null> {
  if (!e.categorias.some((c) => c.categoriaId === categoriaId)) throw new Error("La categoría no existe")
  if (!activa && e.mapeo.some((m) => m.categoriaId === categoriaId)) throw new Error("La categoría está en el mapeo de cargos: elegí otra categoría en el mapeo antes de desactivarla")
  return { estado: { ...e, categorias: e.categorias.map((c) => (c.categoriaId === categoriaId ? { ...c, estado: activa ? "activo" : "inactivo" } : c)) }, resultado: null }
}

export function guardarMapeo(e: EstadoDemo, tipoCargo: TipoCargo, categoriaId: number): Resultado<null> {
  const categoria = e.categorias.find((c) => c.categoriaId === categoriaId)
  if (!categoria || categoria.estado !== "activo") throw new Error("La categoría no existe o está inactiva")
  if (categoria.tipo !== "ingreso") throw new Error("El mapeo de un cargo solo admite categorías de ingreso")
  return { estado: { ...e, mapeo: e.mapeo.map((m) => (m.tipoCargo === tipoCargo ? { ...m, categoriaId } : m)) }, resultado: null }
}
