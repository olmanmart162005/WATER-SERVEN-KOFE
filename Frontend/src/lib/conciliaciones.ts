import { aCentavos, centavosATexto, lempiras } from "@/lib/modulos/dinero"
import type { EstadoConciliacion, ItemHistorial, OrigenConciliacion } from "@/lib/modulos/contratos-conciliaciones"

/** Parámetros del asistente para rehacer una conciliación: mismo origen y periodo, con la versión que se reemplaza. */
export const enlaceRegenerar = (c: Pick<ItemHistorial, "conciliacionId" | "desde" | "hasta" | "origen">) => {
  const q = new URLSearchParams({ desde: c.desde, hasta: c.hasta, reemplaza: c.conciliacionId })
  if (c.origen.tipo === "cuenta") q.set("cuentaId", String(c.origen.cuentaId)); else q.set("banco", c.origen.banco)
  return `/finanzas/conciliacion/nueva?${q}`
}

export const textoOrigen = (o: OrigenConciliacion, cuentas: { cuentaId: number; nombre: string }[]) =>
  o.tipo === "banco" ? `Todas las cuentas de ${o.banco}` : cuentas.find((c) => c.cuentaId === o.cuentaId)?.nombre ?? `Cuenta ${o.cuentaId}`

export const etiquetaEstado: Record<EstadoConciliacion, string> = { vigente: "Vigente", desactualizada: "Desactualizada", reemplazada: "Reemplazada" }
export const varianteEstado = { vigente: "outline", desactualizada: "secondary", reemplazada: "secondary" } as const
export const dineroConciliacion = (valor: string | null | undefined) => valor == null ? "No disponible" : lempiras(valor)
export const diferenciaDinero = (real: string, libro: string) => centavosATexto(aCentavos(real) - aCentavos(libro))
export const hoyHonduras = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Tegucigalpa" }).format(new Date())
export const textoSaldoReal = (valor: string) => {
  const s = valor.trim().replace(/,/g, "")
  if (!/^-?\d{1,12}(\.\d{1,2})?$/.test(s)) return null
  const [entero, decimal = ""] = s.split(".")
  return `${entero}.${decimal.padEnd(2, "0")}`
}

/** La caja no pertenece a un banco: la API entrega banco null y se muestra «Caja». */
export const bancoTexto = (banco: string | null) => banco ?? "Caja"
export const cuentaTexto = (c: { banco: string | null; cuenta: string }) => `${bancoTexto(c.banco)} · ${c.cuenta}`
