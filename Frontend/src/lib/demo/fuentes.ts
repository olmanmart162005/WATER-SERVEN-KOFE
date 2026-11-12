import type { FuenteDemo } from "@/hooks/use-modulo"
import type {
  CargoDetalle, CargosRespuesta, Categoria, Conciliacion, ConexionCobro, ConexionTarifaDetalle, ConexionesTarifaRespuesta, Cuenta,
  InterrupcionesRespuesta, MantenimientosRespuesta, GastoCategoria, Mapeo, Movimiento, MorososRespuesta,
  MovimientosRespuesta, PagoDetalle, PagosPorVerificarRespuesta, PagosRespuesta, PreviaRespuesta, Recaudacion, ResumenMensual,
  ResumenTrimestral, SuspensionesRespuesta,
} from "@/lib/modulos/contratos"

import { almacenDemo } from "./almacen"
import { CALLES, SECTORES, TIPOS_TARIFA, type EstadoDemo } from "./base"
import {
  consultarCargoDetalle, consultarCargos, consultarConexionesCobro, consultarMorosos, consultarPagoDetalle, consultarPagos,
  consultarPorVerificar, consultarPrevia, consultarSuspensiones,
} from "./consultas"
import {
  consultarCategorias, consultarConciliacion, consultarCuentas, consultarGastosCategoria, consultarMapeo, consultarMovimientoDetalle,
  consultarMovimientos, consultarRecaudacion, consultarResumenMensual, consultarResumenTrimestral,
} from "./consultas-finanzas"
import { consultarConexionesTarifa, consultarConexionTarifaDetalle, consultarInterrupciones, consultarMantenimientos } from "./consultas-servicio"
import * as operaciones from "./operaciones"
import * as operacionesFinanzas from "./operaciones-finanzas"
import * as operacionesServicio from "./operaciones-servicio"

/*
 * Punto único por el que las pantallas llegan a la demostración. Todo cuelga de `import.meta.env.DEV`
 * (literal) para que en producción el compilador elimine la semilla, las consultas y las operaciones.
 */

const sinDemo = <T,>(): FuenteDemo<EstadoDemo, T> => ({
  almacen: null,
  proyectar: () => { throw new Error("La demostración solo existe en desarrollo") },
})

/** Operaciones de escritura de la demostración; `null` fuera de desarrollo. */
export const demoOps = import.meta.env.DEV ? operaciones : null
export const demoOpsFinanzas = import.meta.env.DEV ? operacionesFinanzas : null
export const demoOpsServicio = import.meta.env.DEV ? operacionesServicio : null
/** Sectores, calles y tipos de tarifa de la demostración (los de la junta real salen de Catálogos). */
export const demoCatalogos = import.meta.env.DEV ? { sectores: SECTORES, calles: CALLES, tipos: TIPOS_TARIFA } : null

export const fuenteCargos: FuenteDemo<EstadoDemo, CargosRespuesta> =
  import.meta.env.DEV ? { almacen: almacenDemo, proyectar: consultarCargos } : sinDemo()

export const fuenteCargoDetalle = (cargoId: number): FuenteDemo<EstadoDemo, CargoDetalle | null> =>
  import.meta.env.DEV ? { almacen: almacenDemo, proyectar: (estado) => consultarCargoDetalle(estado, cargoId) } : sinDemo()

export const fuentePagos: FuenteDemo<EstadoDemo, PagosRespuesta> =
  import.meta.env.DEV ? { almacen: almacenDemo, proyectar: consultarPagos } : sinDemo()

export const fuentePagoDetalle = (pagoId: number): FuenteDemo<EstadoDemo, PagoDetalle | null> =>
  import.meta.env.DEV ? { almacen: almacenDemo, proyectar: (estado) => consultarPagoDetalle(estado, pagoId) } : sinDemo()

export const fuentePorVerificar: FuenteDemo<EstadoDemo, PagosPorVerificarRespuesta> =
  import.meta.env.DEV ? { almacen: almacenDemo, proyectar: consultarPorVerificar } : sinDemo()

export const fuenteMorosos: FuenteDemo<EstadoDemo, MorososRespuesta> =
  import.meta.env.DEV ? { almacen: almacenDemo, proyectar: consultarMorosos } : sinDemo()

export const fuenteSuspensiones: FuenteDemo<EstadoDemo, SuspensionesRespuesta> =
  import.meta.env.DEV ? { almacen: almacenDemo, proyectar: consultarSuspensiones } : sinDemo()

export const fuentePrevia: FuenteDemo<EstadoDemo, PreviaRespuesta> =
  import.meta.env.DEV ? { almacen: almacenDemo, proyectar: consultarPrevia } : sinDemo()

export const fuenteConexionesCobro: FuenteDemo<EstadoDemo, ConexionCobro[]> =
  import.meta.env.DEV ? { almacen: almacenDemo, proyectar: consultarConexionesCobro } : sinDemo()

export const fuenteCuentas: FuenteDemo<EstadoDemo, Cuenta[]> =
  import.meta.env.DEV ? { almacen: almacenDemo, proyectar: consultarCuentas } : sinDemo()

export const fuenteMovimientos: FuenteDemo<EstadoDemo, MovimientosRespuesta> =
  import.meta.env.DEV ? { almacen: almacenDemo, proyectar: consultarMovimientos } : sinDemo()

export const fuenteMovimientoDetalle = (movimientoId: number): FuenteDemo<EstadoDemo, Movimiento | null> =>
  import.meta.env.DEV ? { almacen: almacenDemo, proyectar: (estado) => consultarMovimientoDetalle(estado, movimientoId) } : sinDemo()

export const fuenteConciliacion: FuenteDemo<EstadoDemo, Conciliacion[]> =
  import.meta.env.DEV ? { almacen: almacenDemo, proyectar: consultarConciliacion } : sinDemo()

export const fuenteCategorias: FuenteDemo<EstadoDemo, Categoria[]> =
  import.meta.env.DEV ? { almacen: almacenDemo, proyectar: consultarCategorias } : sinDemo()

export const fuenteMapeo: FuenteDemo<EstadoDemo, Mapeo[]> =
  import.meta.env.DEV ? { almacen: almacenDemo, proyectar: (estado) => consultarMapeo(estado) } : sinDemo()

export const fuenteResumenMensual: FuenteDemo<EstadoDemo, ResumenMensual[]> =
  import.meta.env.DEV ? { almacen: almacenDemo, proyectar: consultarResumenMensual } : sinDemo()

export const fuenteResumenTrimestral: FuenteDemo<EstadoDemo, ResumenTrimestral[]> =
  import.meta.env.DEV ? { almacen: almacenDemo, proyectar: consultarResumenTrimestral } : sinDemo()

export const fuenteGastosCategoria: FuenteDemo<EstadoDemo, GastoCategoria[]> =
  import.meta.env.DEV ? { almacen: almacenDemo, proyectar: consultarGastosCategoria } : sinDemo()

export const fuenteRecaudacion: FuenteDemo<EstadoDemo, Recaudacion[]> =
  import.meta.env.DEV ? { almacen: almacenDemo, proyectar: consultarRecaudacion } : sinDemo()

export const fuenteConexionesTarifa: FuenteDemo<EstadoDemo, ConexionesTarifaRespuesta> =
  import.meta.env.DEV ? { almacen: almacenDemo, proyectar: consultarConexionesTarifa } : sinDemo()

export const fuenteConexionTarifaDetalle = (conexionId: number): FuenteDemo<EstadoDemo, ConexionTarifaDetalle | null> =>
  import.meta.env.DEV ? { almacen: almacenDemo, proyectar: (estado) => consultarConexionTarifaDetalle(estado, conexionId) } : sinDemo()

export const fuenteInterrupciones: FuenteDemo<EstadoDemo, InterrupcionesRespuesta> =
  import.meta.env.DEV ? { almacen: almacenDemo, proyectar: consultarInterrupciones } : sinDemo()

export const fuenteMantenimientos: FuenteDemo<EstadoDemo, MantenimientosRespuesta> =
  import.meta.env.DEV ? { almacen: almacenDemo, proyectar: consultarMantenimientos } : sinDemo()

export { almacenDemo }
