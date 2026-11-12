import { useMemo } from "react"

import { useCatalogos } from "@/components/catalogos-provider"
import { demoCatalogos } from "@/lib/demo/fuentes"

export type OpcionSector = { id: number; nombre: string }
export type OpcionCalle = { id: number; sectorId: number; nombre: string }
export type OpcionTipoTarifa = { id: number; nombre: string }

/**
 * Sectores, calles y tipos de tarifa activos para llenar selectores. En demostración salen de los datos de ejemplo
 * (sus ids son los de la semilla); con el backend real, de Catálogos de la junta activa.
 */
export function useOpcionesCatalogo(esDemo: boolean) {
  const catalogos = useCatalogos()
  return useMemo(() => {
    if (esDemo && demoCatalogos) {
      return {
        sectores: demoCatalogos.sectores.map((s): OpcionSector => ({ id: s.sectorId, nombre: s.nombre })),
        calles: demoCatalogos.calles.map((c): OpcionCalle => ({ id: c.calleId, sectorId: c.sectorId, nombre: c.nombre })),
        tipos: demoCatalogos.tipos.map((t): OpcionTipoTarifa => ({ id: t.tipoTarifaId, nombre: t.nombre })),
      }
    }
    return {
      sectores: catalogos.sectores.filter((s) => s.activo).map((s): OpcionSector => ({ id: Number(s.id), nombre: s.nombre })),
      calles: catalogos.calles.filter((c) => c.activa).map((c): OpcionCalle => ({ id: Number(c.id), sectorId: Number(c.sectorId ?? 0), nombre: c.nombre })),
      tipos: catalogos.tipos.filter((t) => t.activo).map((t): OpcionTipoTarifa => ({ id: Number(t.id), nombre: t.nombre })),
    }
  }, [esDemo, catalogos.sectores, catalogos.calles, catalogos.tipos])
}
