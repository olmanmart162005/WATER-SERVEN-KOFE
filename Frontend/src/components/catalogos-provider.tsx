import * as React from "react"

import {
  CALLES_INICIALES,
  SECTORES_INICIALES,
  TARIFAS_INICIALES,
  TIPOS_INICIALES,
  type Calle,
  type Sector,
  type Tarifa,
  type TipoTarifa,
} from "@/lib/catalogos"

type CatalogosContextValue = {
  sectores: Sector[]
  setSectores: React.Dispatch<React.SetStateAction<Sector[]>>
  calles: Calle[]
  setCalles: React.Dispatch<React.SetStateAction<Calle[]>>
  tipos: TipoTarifa[]
  setTipos: React.Dispatch<React.SetStateAction<TipoTarifa[]>>
  tarifas: Tarifa[]
  setTarifas: React.Dispatch<React.SetStateAction<Tarifa[]>>
}

const CatalogosContext = React.createContext<CatalogosContextValue | null>(null)

export function CatalogosProvider({ children }: { children: React.ReactNode }) {
  const [sectores, setSectores] = React.useState<Sector[]>(SECTORES_INICIALES)
  const [calles, setCalles] = React.useState<Calle[]>(CALLES_INICIALES)
  const [tipos, setTipos] = React.useState<TipoTarifa[]>(TIPOS_INICIALES)
  const [tarifas, setTarifas] = React.useState<Tarifa[]>(TARIFAS_INICIALES)

  const value = React.useMemo(
    () => ({ sectores, setSectores, calles, setCalles, tipos, setTipos, tarifas, setTarifas }),
    [sectores, calles, tipos, tarifas]
  )

  return <CatalogosContext.Provider value={value}>{children}</CatalogosContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCatalogos() {
  const ctx = React.useContext(CatalogosContext)
  if (!ctx) throw new Error("useCatalogos debe usarse dentro de CatalogosProvider")
  return ctx
}
