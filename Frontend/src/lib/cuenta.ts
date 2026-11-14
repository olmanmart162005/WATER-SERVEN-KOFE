/** Normaliza dinero escrito como texto, sin convertirlo a Number ni realizar cálculos. */
export function normalizarImporte(value: string): string | null {
  const clean = value.trim().replace(/,/g, "")
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(clean) || !/[1-9]/.test(clean)) return null
  const [integer, fraction = ""] = clean.split(".")
  return `${integer.replace(/^0+(?=\d)/, "")}.${fraction.padEnd(2, "0")}`
}