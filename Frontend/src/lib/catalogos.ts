export type Sector = {
  id: string
  nombre: string
  calles: number
  conexiones: number
  activo: boolean
}

export type Calle = {
  id: string
  nombre: string
  /** null = calle sin sector asignado */
  sectorId: string | null
  conexiones: number
  activa: boolean
}

export type TipoTarifa = {
  requiereTerceraEdad?: boolean
  requiereCisterna?: boolean
  id: string
  nombre: string
  descripcion: string
  conexiones: number
  activo: boolean
}

export type Tarifa = {
  id: string
  tipoId: string
  monto: number
  /** fecha ISO (AAAA-MM-DD) */
  desde: string
  /** fecha ISO; null = tarifa vigente, sin fecha final */
  hasta: string | null
}

export const SIN_SECTOR = "sin-sector"

export const moneda = (monto: number) =>
  `L ${monto.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

export const fechaCorta = (iso: string) => {
  const [a, m, d] = iso.split("-")
  return `${d}/${m}/${a}`
}

/** Día anterior a una fecha ISO, en formato ISO */
export const diaAnterior = (iso: string) => {
  const d = new Date(`${iso}T00:00:00`)
  d.setDate(d.getDate() - 1)
  const dos = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`
}

// Datos de ejemplo (mockup)
export const SECTORES_INICIALES: Sector[] = [
  { id: "s1", nombre: "Sector 1", calles: 6, conexiones: 142, activo: true },
  { id: "s2", nombre: "Sector 2", calles: 5, conexiones: 118, activo: true },
  { id: "s3", nombre: "Sector 3", calles: 4, conexiones: 96, activo: true },
  { id: "s4", nombre: "Sector 4", calles: 3, conexiones: 56, activo: true },
  { id: "s5", nombre: "Sector Los Pinos", calles: 0, conexiones: 0, activo: false },
]

export const CALLES_INICIALES: Calle[] = [
  { id: "c1", nombre: "Calle 1", sectorId: "s1", conexiones: 28, activa: true },
  { id: "c2", nombre: "Calle 5", sectorId: "s1", conexiones: 31, activa: true },
  { id: "c3", nombre: "Cuadra 15", sectorId: "s2", conexiones: 24, activa: true },
  { id: "c4", nombre: "Callejón La Ceiba", sectorId: null, conexiones: 9, activa: true },
  { id: "c5", nombre: "Calle 7", sectorId: "s3", conexiones: 0, activa: false },
]

export const TIPOS_INICIALES: TipoTarifa[] = [
  { id: "t1", nombre: "General", descripcion: "Tarifa estándar para viviendas", conexiones: 380, activo: true },
  { id: "t2", nombre: "Tercera edad", descripcion: "Descuento para adultos mayores", conexiones: 32, activo: true },
  { id: "t3", nombre: "Comercial", descripcion: "Negocios, pulperías y talleres", conexiones: 12, activo: true },
  { id: "t4", nombre: "Institucional", descripcion: "Iglesias, escuelas y centros", conexiones: 4, activo: true },
  { id: "t5", nombre: "Promoción 2025", descripcion: "Campaña de pronto pago", conexiones: 0, activo: false },
]

export const TARIFAS_INICIALES: Tarifa[] = [
  { id: "f1", tipoId: "t1", monto: 110, desde: "2026-01-01", hasta: null },
  { id: "f2", tipoId: "t1", monto: 95, desde: "2025-01-01", hasta: "2025-12-31" },
  { id: "f3", tipoId: "t1", monto: 80, desde: "2023-07-01", hasta: "2024-12-31" },
  { id: "f4", tipoId: "t2", monto: 85, desde: "2026-01-01", hasta: null },
  { id: "f5", tipoId: "t3", monto: 220, desde: "2026-01-01", hasta: null },
  { id: "f6", tipoId: "t4", monto: 150, desde: "2026-01-01", hasta: null },
  { id: "f7", tipoId: "t5", monto: 95, desde: "2025-01-01", hasta: null },
]
