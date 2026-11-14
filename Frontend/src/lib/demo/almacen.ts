import { crearAlmacenDemo } from "@/lib/modulos/fuente"

import type { EstadoDemo } from "./base"
import { crearSemilla } from "./semilla"

/**
 * Estado en memoria de la demostración. Es `null` fuera de desarrollo: el literal `import.meta.env.DEV`
 * se sustituye al compilar y la semilla no llega al paquete de producción.
 */
export const almacenDemo = import.meta.env.DEV ? crearAlmacenDemo<EstadoDemo>(crearSemilla) : null
