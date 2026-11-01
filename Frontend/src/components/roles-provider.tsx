import * as React from "react"

import { ROLES_INICIALES, type Rol } from "@/lib/roles"

type RolesContextValue = {
  roles: Rol[]
  guardarRol: (rol: Rol) => void
  nombreDeRol: (id: string) => string
}

const RolesContext = React.createContext<RolesContextValue | null>(null)

export function RolesProvider({ children }: { children: React.ReactNode }) {
  const [roles, setRoles] = React.useState<Rol[]>(ROLES_INICIALES)

  const value = React.useMemo<RolesContextValue>(
    () => ({
      roles,
      guardarRol: (rol) =>
        setRoles((prev) =>
          prev.some((x) => x.id === rol.id)
            ? prev.map((x) => (x.id === rol.id ? rol : x))
            : [...prev, rol]
        ),
      nombreDeRol: (id) => roles.find((r) => r.id === id)?.nombre ?? "Sin rol",
    }),
    [roles]
  )

  return <RolesContext.Provider value={value}>{children}</RolesContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useRoles() {
  const ctx = React.useContext(RolesContext)
  if (!ctx) throw new Error("useRoles debe usarse dentro de RolesProvider")
  return ctx
}
