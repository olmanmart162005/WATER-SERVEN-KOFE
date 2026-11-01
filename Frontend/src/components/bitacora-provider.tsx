import * as React from "react"

import { BITACORA_INICIAL, type AccionBitacora, type RegistroBitacora } from "@/lib/bitacora"

// Usuario con sesión iniciada (mockup, hasta que exista un inicio de sesión real)
const USUARIO_ACTUAL = { usuario: "m.reyes", rol: "Tesorero", ip: "192.168.1.24" }

export type EntradaBitacora = {
  accion: AccionBitacora
  tabla: string | null
  registro: string | null
  detalle: string
}

type BitacoraContextValue = {
  registros: RegistroBitacora[]
  /** Anota una acción del usuario actual, con la fecha y hora de este momento */
  registrar: (entrada: EntradaBitacora) => void
}

const BitacoraContext = React.createContext<BitacoraContextValue | null>(null)

export function BitacoraProvider({ children }: { children: React.ReactNode }) {
  const [registros, setRegistros] = React.useState<RegistroBitacora[]>(BITACORA_INICIAL)

  const value = React.useMemo<BitacoraContextValue>(
    () => ({
      registros,
      registrar: (entrada) =>
        setRegistros((prev) => [
          ...prev,
          { ...USUARIO_ACTUAL, ...entrada, id: crypto.randomUUID(), fecha: new Date() },
        ]),
    }),
    [registros]
  )

  return <BitacoraContext.Provider value={value}>{children}</BitacoraContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useBitacora() {
  const ctx = React.useContext(BitacoraContext)
  if (!ctx) throw new Error("useBitacora debe usarse dentro de BitacoraProvider")
  return ctx
}
