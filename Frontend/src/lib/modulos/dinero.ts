/** Dinero como texto decimal y centavos enteros (RULES §7.2). Sin dependencias: lo importan también las pruebas de Backend. */

/** «110.00» → «L 110.00»; «1234567.5» no llega: el contrato entrega siempre dos decimales. Sin aritmética con Number. */
export const lempiras = (valor: string) => {
  const negativo = valor.startsWith("-")
  const [enteros, decimales = "00"] = valor.replace("-", "").split(".")
  const miles = enteros.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
  return `${negativo ? "-" : ""}L ${miles}.${decimales.padEnd(2, "0").slice(0, 2)}`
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
