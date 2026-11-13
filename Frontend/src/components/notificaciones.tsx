import { useSyncExternalStore } from "react"
import { Toaster } from "sileo"
import "sileo/styles.css"

import { useTheme } from "@/components/theme-provider"

const consulta = "(prefers-color-scheme: dark)"
const suscribir = (cb: () => void) => { const m = window.matchMedia(consulta); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb) }
const sistemaOscuro = () => window.matchMedia(consulta).matches

/**
 * Notificaciones de la aplicación (librería sileo). Se montan una sola vez; las pantallas usan `avisar`
 * (`@/lib/avisar`). La ficha toma el color de la tarjeta del tema claro u oscuro; los colores de estado y la
 * tipografía se definen en `index.css` (sección «Notificaciones»).
 */
export function Notificaciones() {
  const { mode } = useTheme()
  const sistema = useSyncExternalStore(suscribir, sistemaOscuro, () => false)
  const oscuro = mode === "dark" || (mode === "system" && sistema)
  // sileo nombra el tema al revés (usa «dark» para fichas claras), por eso se invierte.
  return <Toaster position="top-center" offset={{ top: 16 }} theme={oscuro ? "light" : "dark"} options={{ fill: oscuro ? "oklch(0.235 0 0)" : "oklch(1 0 0)", roundness: 16 }} />
}
