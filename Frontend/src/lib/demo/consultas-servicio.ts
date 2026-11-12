import type {
  ConexionTarifaDetalle, ConexionesTarifaRespuesta, InterrupcionesRespuesta, MantenimientosRespuesta,
} from "../modulos/contratos.ts"
import type { Consulta } from "../modulos/fuente.ts"
import { aCentavos, aTexto, type EstadoDemo } from "./base.ts"
import { conexionesTarifa, detalleTarifa } from "./vistas.ts"

/* Lo que devolvería el servidor en Tarifa por conexión y Servicio: mismos filtros, orden, paginación y resumen que el contrato. */

const incluye = (texto: string, busqueda: unknown) => !busqueda || texto.toLowerCase().includes(String(busqueda).toLowerCase())
const suma = (valores: number[]) => valores.reduce((a, b) => a + b, 0)
const cortar = <T>(items: T[], c: Consulta) => {
  const limite = Math.min(500, Math.max(1, Number(c.limit ?? 50)))
  const desde = Math.max(0, Number(c.offset ?? 0))
  return items.slice(desde, desde + limite)
}
const diaDe = (instante: string) => instante.slice(0, 10)
const booleano = (valor: unknown) => valor === true || valor === "true"

/** `resumen` describe las conexiones **activas** (las que se facturan), sin depender de filtros ni paginación. */
export function consultarConexionesTarifa(e: EstadoDemo, c: Consulta): ConexionesTarifaRespuesta {
  const todas = conexionesTarifa(e)
  const dato = (conexionId: number) => e.conexiones.find((x) => x.conexionId === conexionId)!
  const filtradas = todas
    .filter((x) => !c.sectorId || dato(x.conexionId).sectorId === Number(c.sectorId))
    .filter((x) => !c.tipoTarifaId || x.tipoTarifaId === Number(c.tipoTarifaId))
    .filter((x) => c.excepcion === undefined || x.tieneExcepcion === booleano(c.excepcion))
    .filter((x) => c.terceraEdad === undefined || x.esTerceraEdad === booleano(c.terceraEdad))
    .filter((x) => c.cisterna === undefined || x.tieneCisterna === booleano(c.cisterna))
    .filter((x) => !c.q || incluye(`${x.codigo} ${x.abonado}`, c.q))
    .sort((a, b) => a.codigo.localeCompare(b.codigo))
  const activas = todas.filter((x) => dato(x.conexionId).estado === "activa")
  const grupos = new Map<string, { conexiones: number; monto: string | null; total: number }>()
  for (const x of activas) {
    const g = grupos.get(x.tarifa ?? "SIN_TARIFA") ?? { conexiones: 0, monto: x.montoVigente, total: 0 }
    g.conexiones += 1
    g.total += x.montoVigente ? aCentavos(x.montoVigente) : 0
    grupos.set(x.tarifa ?? "SIN_TARIFA", g)
  }
  return {
    items: cortar(filtradas, c),
    total: filtradas.length,
    resumen: {
      conexiones: activas.length,
      conExcepcion: activas.filter((x) => x.tieneExcepcion).length,
      terceraEdad: activas.filter((x) => x.esTerceraEdad).length,
      conCisterna: activas.filter((x) => x.tieneCisterna).length,
      proyeccionMensual: aTexto(suma(activas.map((x) => (x.montoVigente ? aCentavos(x.montoVigente) : 0)))),
      porTarifa: [...grupos.entries()].map(([tarifa, g]) => ({ tarifa, conexiones: g.conexiones, montoMensual: g.monto, montoTotal: aTexto(g.total) })),
    },
  }
}

export const consultarConexionTarifaDetalle = (e: EstadoDemo, conexionId: number): ConexionTarifaDetalle | null => detalleTarifa(e, conexionId)

/** `estado`: abierta = sin fecha de fin; cerrada = con fecha de fin. */
export function consultarInterrupciones(e: EstadoDemo, c: Consulta): InterrupcionesRespuesta {
  const filtradas = e.interrupciones
    .filter((x) => !c.sectorId || x.sectorId === Number(c.sectorId))
    .filter((x) => !c.calleId || x.calleId === Number(c.calleId))
    .filter((x) => c.programada === undefined || x.programada === booleano(c.programada))
    .filter((x) => !c.estado || (c.estado === "abierta" ? x.fechaFin === null : x.fechaFin !== null))
    .filter((x) => !c.desde || diaDe(x.fechaInicio) >= String(c.desde))
    .filter((x) => !c.hasta || diaDe(x.fechaInicio) <= String(c.hasta))
    .filter((x) => !c.q || incluye(`${x.motivo} ${x.calleNombre} ${x.sectorNombre}`, c.q))
    .sort((a, b) => Date.parse(b.fechaInicio) - Date.parse(a.fechaInicio) || b.interrupcionId - a.interrupcionId)
  const ahora = Date.now()
  const abiertas = e.interrupciones.filter((x) => x.fechaFin === null)
  return {
    items: cortar(filtradas, c),
    total: filtradas.length,
    resumen: {
      enCurso: abiertas.filter((x) => Date.parse(x.fechaInicio) <= ahora).length,
      programadas: abiertas.filter((x) => Date.parse(x.fechaInicio) > ahora).length,
      sinNotificar: abiertas.filter((x) => !x.notificada).length,
    },
  }
}

/** `resumen` no depende de filtros ni paginación; `costoTotal` no cuenta los cancelados. */
export function consultarMantenimientos(e: EstadoDemo, c: Consulta): MantenimientosRespuesta {
  const filtrados = e.mantenimientos
    .filter((x) => !c.sectorId || x.sectorId === Number(c.sectorId))
    .filter((x) => !c.tipo || x.tipo === c.tipo)
    .filter((x) => !c.estado || x.estado === c.estado)
    .filter((x) => !c.desde || x.fechaReporte >= String(c.desde))
    .filter((x) => !c.hasta || x.fechaReporte <= String(c.hasta))
    .filter((x) => !c.q || incluye(`${x.titulo} ${x.responsable ?? ""} ${x.sectorNombre ?? ""}`, c.q))
    .sort((a, b) => b.fechaReporte.localeCompare(a.fechaReporte) || b.mantenimientoId - a.mantenimientoId)
  const todos = e.mantenimientos
  return {
    items: cortar(filtrados, c),
    total: filtrados.length,
    resumen: {
      pendientes: todos.filter((x) => x.estado === "pendiente").length,
      enProceso: todos.filter((x) => x.estado === "en_proceso").length,
      resueltos: todos.filter((x) => x.estado === "resuelto").length,
      costoTotal: aTexto(suma(todos.filter((x) => x.estado !== "cancelado").map((x) => aCentavos(x.costo)))),
    },
  }
}
