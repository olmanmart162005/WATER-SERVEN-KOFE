import type {
  Categoria, Cargo, Cuenta, EstadoConexionApi, Interrupcion, Mantenimiento, Movimiento, PagoDetalle, SaldoBancario,
  Suspension, TipoCargo,
} from "../modulos/contratos.ts"
import { hoyLocal } from "../operaciones-api.ts"

/*
 * Datos de demostración (solo desarrollo, T32). Importes en centavos enteros: sin aritmética financiera con decimales.
 * Los nombres visibles coinciden con los de las pantallas de Abonados, pero el modelo es el del diccionario de datos.
 */

export const HOY = hoyLocal()
export const DIA_VENCIMIENTO = 15
export const UMBRAL_MESES = 3
export const EDAD_TERCERA_EDAD = 60
export const COSTO_PEGUE = 35000
export const COSTO_RECONEXION = 35000
export const TARIFAS_DESDE = "2024-01-01"
export const USUARIO_DEMO = 1

/** Importe de dos decimales («110.00») → centavos enteros, sin aritmética de coma flotante. */
export const aCentavos = (valor: string) => Number(valor.replace(".", ""))
export const aTexto = (centavos: number) => {
  const signo = centavos < 0 ? "-" : ""
  const abs = Math.abs(centavos)
  return `${signo}${Math.trunc(abs / 100)}.${String(abs % 100).padStart(2, "0")}`
}

export const dos = (n: number) => String(n).padStart(2, "0")
export const fechaDe = (anio: number, mes: number, dia: number) => `${anio}-${dos(mes)}-${dos(dia)}`
export const sumarMeses = (periodo: string, n: number) => {
  const [anio, mes] = periodo.split("-").map(Number)
  const total = anio * 12 + (mes - 1) + n
  return fechaDe(Math.floor(total / 12), (total % 12) + 1, 1)
}
export const sumarDias = (fecha: string, n: number) => {
  const d = new Date(`${fecha}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
export const finDeMes = (periodo: string) => sumarDias(sumarMeses(periodo, 1), -1)
export const diasEntre = (desde: string, hasta: string) =>
  Math.round((Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / 86_400_000)
export const minFecha = (a: string, b: string) => (a < b ? a : b)
/** Honduras no usa horario de verano: UTC−6 todo el año. */
export const instanteLocal = (fecha: string, hora = "09:00:00") => `${fecha}T${hora}-06:00`
/** Instante actual con la zona de la junta. */
export const ahoraLocal = () => instanteLocal(HOY, new Date().toTimeString().slice(0, 8))
export const edadA =(nacimiento: string, referencia = HOY) => {
  const [y, m, d] = nacimiento.split("-").map(Number)
  const [ry, rm, rd] = referencia.split("-").map(Number)
  return ry - y - (rm < m || (rm === m && rd < d) ? 1 : 0)
}

export const PERIODO_ACTUAL = `${HOY.slice(0, 7)}-01`
/** Los últimos 10 meses, del más antiguo al actual. */
export const PERIODOS = Array.from({ length: 10 }, (_, i) => sumarMeses(PERIODO_ACTUAL, i - 9))

export type SectorDemo = { sectorId: number; nombre: string }
export type CalleDemo = { calleId: number; sectorId: number; nombre: string }
export type TipoTarifaDemo = {
  tipoTarifaId: number; codigo: string; nombre: string; requiereTerceraEdad: boolean; requiereCisterna: boolean; monto: number
}
export type AbonadoDemo = { abonadoId: number; nombre: string; dni: string; correo: string; fechaNacimiento: string }
export type ConexionDemo = {
  conexionId: number; codigo: string; abonadoId: number; sectorId: number; calleId: number | null
  bloque: string | null; numeroCasa: string | null; direccion: string; estado: EstadoConexionApi
  fechaSolicitud: string; fechaAlta: string | null; tieneCisterna: boolean; excepcionTipoId: number | null
  /** cuántos de los meses más recientes quedan sin pagar (solo para generar la semilla) */
  atraso: number
  /** el mes más antiguo sin pagar tiene un abono parcial */
  parcial?: boolean
}

export const SECTORES: SectorDemo[] = [
  { sectorId: 1, nombre: "Sector Centro" },
  { sectorId: 2, nombre: "Sector Norte" },
  { sectorId: 3, nombre: "Sector Los Pinos" },
]
export const CALLES: CalleDemo[] = [
  { calleId: 1, sectorId: 1, nombre: "Calle Principal" },
  { calleId: 2, sectorId: 1, nombre: "Calle del Comercio" },
  { calleId: 3, sectorId: 2, nombre: "Calle Las Flores" },
  { calleId: 4, sectorId: 2, nombre: "Calle El Mirador" },
  { calleId: 5, sectorId: 3, nombre: "Calle Los Pinos" },
  { calleId: 6, sectorId: 3, nombre: "Calle del Río" },
]
export const TIPOS_TARIFA: TipoTarifaDemo[] = [
  { tipoTarifaId: 1, codigo: "GENERAL", nombre: "General", requiereTerceraEdad: false, requiereCisterna: false, monto: 11000 },
  { tipoTarifaId: 2, codigo: "TERCERA_EDAD", nombre: "Tercera edad", requiereTerceraEdad: true, requiereCisterna: false, monto: 8500 },
  { tipoTarifaId: 3, codigo: "CISTERNA", nombre: "Cisterna", requiereTerceraEdad: false, requiereCisterna: true, monto: 15000 },
  { tipoTarifaId: 4, codigo: "CISTERNA_TERCERA_EDAD", nombre: "Cisterna tercera edad", requiereTerceraEdad: true, requiereCisterna: true, monto: 12000 },
]

export const ABONADOS: AbonadoDemo[] = [
  { abonadoId: 1, correo: "abonado1@example.test", nombre: "Rigoberto Mendoza", dni: "0801194804508", fechaNacimiento: "1948-03-14" },
  { abonadoId: 2, correo: "abonado2@example.test", nombre: "Marta Lizeth Zelaya", dni: "0801198512334", fechaNacimiento: "1985-07-02" },
  { abonadoId: 3, correo: "abonado3@example.test", nombre: "Dolores Banegas", dni: "0801195122171", fechaNacimiento: "1951-11-23" },
  { abonadoId: 4, correo: "abonado4@example.test", nombre: "Carlos Euceda", dni: "0801199030815", fechaNacimiento: "1990-01-30" },
  { abonadoId: 5, correo: "abonado5@example.test", nombre: "Sonia Pineda", dni: "0801197908162", fechaNacimiento: "1979-05-19" },
  { abonadoId: 6, correo: "abonado6@example.test", nombre: "Josefa Maradiaga", dni: "0801195606644", fechaNacimiento: "1956-09-08" },
  { abonadoId: 7, correo: "abonado7@example.test", nombre: "Luis Alonzo Reyes", dni: "0801198811203", fechaNacimiento: "1988-12-11" },
  { abonadoId: 8, correo: "abonado8@example.test", nombre: "Ana Cecilia Flores", dni: "0801197302987", fechaNacimiento: "1973-04-27" },
]

export const CONEXIONES: ConexionDemo[] = [
  { conexionId: 1, codigo: "A0001", abonadoId: 1, sectorId: 1, calleId: 1, bloque: null, numeroCasa: "14", direccion: "Calle Principal, casa 14", estado: "activa", fechaSolicitud: "2023-04-20", fechaAlta: "2023-05-10", tieneCisterna: false, excepcionTipoId: null, atraso: 1 },
  { conexionId: 2, codigo: "A0009", abonadoId: 2, sectorId: 1, calleId: 2, bloque: null, numeroCasa: "3", direccion: "Calle del Comercio, casa 3", estado: "activa", fechaSolicitud: "2023-01-02", fechaAlta: "2023-01-12", tieneCisterna: false, excepcionTipoId: null, atraso: 2, parcial: true },
  { conexionId: 3, codigo: "A0021", abonadoId: 3, sectorId: 2, calleId: 3, bloque: null, numeroCasa: "21", direccion: "Calle Las Flores, casa 21", estado: "suspendida", fechaSolicitud: "2022-07-15", fechaAlta: "2022-08-03", tieneCisterna: false, excepcionTipoId: null, atraso: 5 },
  { conexionId: 4, codigo: "A0034", abonadoId: 4, sectorId: 2, calleId: 4, bloque: null, numeroCasa: "8", direccion: "Calle El Mirador, casa 8", estado: "solicitada", fechaSolicitud: sumarDias(HOY, -30), fechaAlta: null, tieneCisterna: false, excepcionTipoId: null, atraso: 0 },
  { conexionId: 5, codigo: "A0040", abonadoId: 5, sectorId: 3, calleId: 5, bloque: null, numeroCasa: "5", direccion: "Calle Los Pinos, casa 5", estado: "cancelada", fechaSolicitud: "2021-10-30", fechaAlta: "2021-11-15", tieneCisterna: false, excepcionTipoId: null, atraso: 0 },
  { conexionId: 6, codigo: "A0052", abonadoId: 6, sectorId: 1, calleId: 1, bloque: null, numeroCasa: "27", direccion: "Calle Principal, casa 27", estado: "activa", fechaSolicitud: "2024-01-20", fechaAlta: "2024-02-02", tieneCisterna: false, excepcionTipoId: null, atraso: 0 },
  { conexionId: 7, codigo: "A0063", abonadoId: 7, sectorId: 3, calleId: 6, bloque: null, numeroCasa: "11", direccion: "Calle del Río, casa 11", estado: "activa", fechaSolicitud: "2024-06-01", fechaAlta: "2024-06-18", tieneCisterna: true, excepcionTipoId: 1, atraso: 4 },
  { conexionId: 8, codigo: "A0071", abonadoId: 8, sectorId: 2, calleId: null, bloque: "B", numeroCasa: "12", direccion: "Bloque B, casa 12", estado: "activa", fechaSolicitud: "2024-12-20", fechaAlta: "2025-01-09", tieneCisterna: true, excepcionTipoId: null, atraso: 0 },
]

export const tipoTarifaDe = (conexion: ConexionDemo, abonado: AbonadoDemo): TipoTarifaDemo => {
  if (conexion.excepcionTipoId !== null) return TIPOS_TARIFA.find((t) => t.tipoTarifaId === conexion.excepcionTipoId)!
  const tercera = edadA(abonado.fechaNacimiento) >= EDAD_TERCERA_EDAD
  return TIPOS_TARIFA.find((t) => t.requiereTerceraEdad === tercera && t.requiereCisterna === conexion.tieneCisterna)!
}

/** Un cargo guarda el monto fijado al generarlo; saldo y estado se calculan desde los pagos (como en la base). */
export type CargoBase = Omit<Cargo, "saldo" | "estado">
export type CuentaBase = Omit<Cuenta, "saldoCalculado">

export type EstadoDemo = {
  abonados: AbonadoDemo[]
  conexiones: ConexionDemo[]
  cuentas: CuentaBase[]
  categorias: Categoria[]
  mapeo: { tipoCargo: TipoCargo; categoriaId: number }[]
  cargos: CargoBase[]
  pagos: PagoDetalle[]
  movimientos: Movimiento[]
  saldos: SaldoBancario[]
  suspensiones: Suspension[]
  interrupciones: Interrupcion[]
  mantenimientos: Mantenimiento[]
}
