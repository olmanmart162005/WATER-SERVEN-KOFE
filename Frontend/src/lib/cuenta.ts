export type Cargo = {
  id: string
  conexionId: string
  concepto: string
  /** fechas ISO (AAAA-MM-DD) */
  emision: string
  vence: string
  monto: number
  saldo: number
}

export type EstadoCargo = "Pendiente" | "Parcial" | "Pagado"

export const estadoCargo = (c: Pick<Cargo, "monto" | "saldo">): EstadoCargo =>
  c.saldo <= 0 ? "Pagado" : c.saldo < c.monto ? "Parcial" : "Pendiente"

export const METODOS_PAGO = ["Cooperativa", "Efectivo", "Transferencia"] as const
export type MetodoPago = (typeof METODOS_PAGO)[number]

export type Aplicacion = { cargoId: string; monto: number }

export type Pago = {
  id: string
  conexionId: string
  fecha: string
  referencia: string
  metodo: MetodoPago
  total: number
  /** año del talonario */
  anio: number
  estado: "Válido" | "Anulado"
  aplicaciones: Aplicacion[]
}

export type NuevoPago = Omit<Pago, "id" | "total" | "estado">

const sumar = (valores: number[]) => valores.reduce((a, b) => a + b, 0)

/** Totales de una conexión; el saldo siempre se calcula desde los cargos */
export const resumenDeCuenta = (cargos: Cargo[], pagos: Pago[]) => {
  const cargado = sumar(cargos.map((c) => c.monto))
  const saldo = sumar(cargos.map((c) => c.saldo))
  const validos = pagos.filter((p) => p.estado === "Válido")
  const ultimoPago =
    validos.map((p) => p.fecha).sort((a, b) => b.localeCompare(a))[0] ?? null
  return { cargado, pagado: cargado - saldo, saldo, ultimoPago }
}

// ---------- Datos de ejemplo (mockup) ----------

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]
const dos = (n: number) => String(n).padStart(2, "0")

const mensualidad = (conexionId: string, mes: number, monto: number, saldo: number): Cargo => ({
  id: `${conexionId}-m2026-${dos(mes)}`,
  conexionId,
  concepto: `Mensualidad · ${MESES[mes - 1]} 2026`,
  emision: `2026-${dos(mes)}-01`,
  vence: `2026-${dos(mes)}-${dos(new Date(2026, mes, 0).getDate())}`,
  monto,
  saldo,
})

export const CARGOS_INICIALES: Cargo[] = [
  // A0009 · Marta Lizeth Zelaya
  ...[1, 2, 3, 4, 5, 6, 7, 8].map((m) => mensualidad("x2", m, 110, 0)),
  mensualidad("x2", 9, 110, 50),
  mensualidad("x2", 10, 110, 110),
  {
    id: "x2-multa-2026-09",
    conexionId: "x2",
    concepto: "Multa de asamblea",
    emision: "2026-09-12",
    vence: "2026-09-12",
    monto: 50,
    saldo: 50,
  },
  // A0001 · Rigoberto Mendoza
  mensualidad("x1", 10, 85, 0),
  // A0021 · Dolores Banegas (suspendida por mora)
  mensualidad("x3", 7, 110, 110),
  mensualidad("x3", 8, 110, 110),
  mensualidad("x3", 9, 110, 110),
]

const pagoX2 = (
  n: number,
  fecha: string,
  metodo: MetodoPago,
  referencia: string,
  cargoId: string,
  monto = 110,
  estado: Pago["estado"] = "Válido"
): Pago => ({
  id: `p-x2-${n}`,
  conexionId: "x2",
  fecha,
  referencia,
  metodo,
  total: monto,
  anio: 2026,
  estado,
  aplicaciones: estado === "Válido" ? [{ cargoId, monto }] : [],
})

export const PAGOS_INICIALES: Pago[] = [
  pagoX2(1, "2026-02-02", "Cooperativa", "COOP-801105", "x2-m2026-01"),
  pagoX2(2, "2026-03-02", "Cooperativa", "COOP-812340", "x2-m2026-02"),
  pagoX2(3, "2026-04-02", "Cooperativa", "COOP-826718", "x2-m2026-03"),
  pagoX2(4, "2026-05-04", "Cooperativa", "COOP-835902", "x2-m2026-04"),
  pagoX2(5, "2026-06-02", "Transferencia", "TRF-120044", "x2-m2026-05"),
  pagoX2(6, "2026-07-03", "Cooperativa", "COOP-846220", "x2-m2026-06"),
  pagoX2(7, "2026-07-03", "Cooperativa", "COOP-846231", "x2-m2026-06", 110, "Anulado"),
  pagoX2(8, "2026-08-04", "Efectivo", "", "x2-m2026-07"),
  pagoX2(9, "2026-09-02", "Cooperativa", "COOP-871003", "x2-m2026-08"),
  pagoX2(10, "2026-10-05", "Cooperativa", "COOP-884512", "x2-m2026-09", 60),
  {
    id: "p-x1-1",
    conexionId: "x1",
    fecha: "2026-10-08",
    referencia: "",
    metodo: "Efectivo",
    total: 85,
    anio: 2026,
    estado: "Válido",
    aplicaciones: [{ cargoId: "x1-m2026-10", monto: 85 }],
  },
]
