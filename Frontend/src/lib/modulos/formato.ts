const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]

/** «110.00» → «L 110.00»; «1234567.5» no llega: el contrato entrega siempre dos decimales. Sin aritmética con Number. */
export const lempiras = (valor: string) => {
  const negativo = valor.startsWith("-")
  const [enteros, decimales = "00"] = valor.replace("-", "").split(".")
  const miles = enteros.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
  return `${negativo ? "-" : ""}L ${miles}.${decimales.padEnd(2, "0").slice(0, 2)}`
}

/** «2026-10-01» → «01/10/2026» (fecha civil: no pasa por Date, no hay conversión a UTC). */
export const fechaCorta = (iso: string) => {
  const [a, m, d] = iso.split("-")
  return `${d}/${m}/${a}`
}

/** «2026-10-01» → «oct 2026». */
export const periodoCorto = (iso: string) => {
  const [a, m] = iso.split("-")
  return `${MESES[Number(m) - 1]} ${a}`
}

/** Los últimos `n` periodos (primer día del mes), del más reciente al más antiguo, a partir de una fecha civil. */
export const ultimosPeriodos = (hoy: string, n: number) => {
  const [anio, mes] = hoy.split("-").map(Number)
  return Array.from({ length: n }, (_, i) => {
    const total = anio * 12 + (mes - 1) - i
    return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}-01`
  })
}

/** Últimos `n` fines de mes ya cerrados (anteriores a `hoy`), del más reciente al más antiguo. */
export const finesDeMesCerrados = (hoy: string, n: number) => {
  const [anio, mes] = hoy.split("-").map(Number)
  return Array.from({ length: n + 1 }, (_, i) => {
    const total = anio * 12 + (mes - 1) - i
    const a = Math.floor(total / 12)
    const m = (total % 12) + 1
    const ultimoDia = new Date(Date.UTC(a, m, 0)).getUTCDate()
    return `${a}-${String(m).padStart(2, "0")}-${String(ultimoDia).padStart(2, "0")}`
  }).filter((fecha) => fecha < hoy).slice(0, n)
}

/** Dos periodos hacia atrás y dos hacia adelante a partir de una fecha civil, del más futuro al más antiguo. */
export const periodosCercanos = (hoy: string) => {
  const [anio, mes] = hoy.split("-").map(Number)
  return [2, 1, 0, -1, -2].map((delta) => {
    const total = anio * 12 + (mes - 1) + delta
    return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}-01`
  })
}

/** Texto decimal de un importe escrito por la persona («1500», «1,500.5», «12.30») o null si no es válido. */
export const aDinero = (texto: string) => {
  const limpio = texto.trim().replace(/,/g, "")
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(limpio)) return null
  const [enteros, decimales = ""] = limpio.split(".")
  return `${enteros.replace(/^0+(?=\d)/, "")}.${decimales.padEnd(2, "0")}`
}

/** Importe de dos decimales («110.00») → centavos enteros (11000), sin aritmética de coma flotante. */
export const aCentavos = (valor: string) => BigInt(valor.replace(".", ""))

/** Suma de importes en texto, en centavos enteros. */
export const sumarDinero = (valores: string[]) => valores.reduce((total, v) => total + aCentavos(v), 0n)

export const centavosATexto = (centavos: bigint) => {
  const abs = centavos < 0n ? -centavos : centavos
  return `${centavos < 0n ? "-" : ""}${abs / 100n}.${String(abs % 100n).padStart(2, "0")}`
}

/** Porcentaje de importes enteros; redondeo exacto y texto para presentación. */
export const porcentajeDinero = (parte: bigint, total: bigint, decimales = 0) => {
  if (total <= 0n) return "0"
  const escala = 10n ** BigInt(decimales)
  const redondeado = (parte * 100n * escala + total / 2n) / total
  if (decimales === 0) return String(redondeado)
  const fraccion = String(redondeado % escala).padStart(decimales, "0").replace(/0+$/, "")
  return `${redondeado / escala}${fraccion ? `.${fraccion}` : ""}`
}

import { fechaHora12 } from "../hora-honduras"

const ZONA_JUNTA = "America/Tegucigalpa"
const partesLocales = (iso: string) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: ZONA_JUNTA, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false })
    .format(new Date(iso))

/** Instante con zona → «AAAA-MM-DDTHH:mm» en la hora de la junta (valor de un campo `datetime-local`). */
export const instanteALocal = (iso: string) => partesLocales(iso).replace(" ", "T")

/** «AAAA-MM-DDTHH:mm» (hora de la junta, UTC−6 todo el año) → instante con zona. */
export const localAInstante = (local: string) => `${local}:00-06:00`

/** Instante con zona → «dd/mm/aaaa h:mm a. m.» (12 horas) en la hora de Honduras. */
export const fechaHora = (iso: string) => fechaHora12(iso)

/** Situación de una interrupción respecto de un instante `ahora` (milisegundos): finalizada, programada o en curso. */
export const situacionInterrupcion = (fechaInicio: string, fechaFin: string | null, ahora: number) =>
  fechaFin ? "Finalizada" : Date.parse(fechaInicio) > ahora ? "Programada" : "En curso"

/** El instante actual, con zona y a la hora de la junta (precisión de minutos). */
export const instanteAhora = () => localAInstante(instanteALocal(new Date().toISOString()))
