import type {
  CargoDetalle, CargosRespuesta, ConexionCobro, MorososRespuesta, PagoDetalle, PagosPorVerificarRespuesta, PagosRespuesta,
  PreviaRespuesta, SuspensionesRespuesta,
} from "../modulos/contratos.ts"
import type { Consulta } from "../modulos/fuente.ts"
import { aCentavos, aTexto, HOY, SECTORES, tipoTarifaDe, type EstadoDemo } from "./base.ts"
import { morosos, pagosPorVerificar, previaMensualidades, proyectarCargos } from "./vistas.ts"
import { centavosATexto,sumarDinero } from "../modulos/formato.ts"

/* Lo que devolvería el servidor para cada lista: mismos filtros, orden y paginación que el contrato. */

const incluye = (texto: string, busqueda: unknown) => !busqueda || texto.toLowerCase().includes(String(busqueda).toLowerCase())
const cortar = <T>(items: T[], c: Consulta) => {
  const limite = Math.min(500, Math.max(1, Number(c.limit ?? 50)))
  const desde = Math.max(0, Number(c.offset ?? 0))
  return items.slice(desde, desde + limite)
}
const suma = (valores: number[]) => valores.reduce((a, b) => a + b, 0)

export function consultarCargos(e: EstadoDemo, c: Consulta): CargosRespuesta {
  const todos = proyectarCargos(e)
  const estados = c.estado ? String(c.estado).split(",") : null
  const filtrados = todos
    .filter((x) => !c.conexionId || x.conexionId === Number(c.conexionId))
    .filter((x) => !c.tipo || x.tipo === c.tipo)
    .filter((x) => !estados || estados.includes(x.estado))
    .filter((x) => !c.periodo || x.periodo === c.periodo)
    .filter((x) => !c.vencidos || (x.estado !== "anulado" && aCentavos(x.saldo) > 0 && x.fechaVencimiento < HOY))
    .filter((x) => !c.desde || x.fechaEmision >= String(c.desde))
    .filter((x) => !c.hasta || x.fechaEmision <= String(c.hasta))
    .filter((x) => !c.q || incluye(`${x.conexionCodigo} ${x.abonadoNombre} ${x.descripcion ?? ""} ${x.tipo}`, c.q))
    .sort((a, b) => b.fechaEmision.localeCompare(a.fechaEmision) || b.cargoId - a.cargoId)
  const vigentes = todos.filter((x) => x.estado !== "anulado")
  const vencidos = vigentes.filter((x) => aCentavos(x.saldo) > 0 && x.fechaVencimiento < HOY)
  const anulados = todos.filter((x) => x.estado === "anulado")
  return {
    items: cortar(filtrados, c),
    total: filtrados.length,
    resumen: {
      pendiente: aTexto(suma(vigentes.map((x) => aCentavos(x.saldo)))),
      cobrado: aTexto(suma(vigentes.map((x) => aCentavos(x.monto) - aCentavos(x.saldo)))),
      vencidos: { cantidad: vencidos.length, monto: aTexto(suma(vencidos.map((x) => aCentavos(x.saldo)))) },
      anulados: { cantidad: anulados.length, monto: aTexto(suma(anulados.map((x) => aCentavos(x.monto)))) },
    },
  }
}

export function consultarCargoDetalle(e: EstadoDemo, cargoId: number): CargoDetalle | null {
  const cargo = proyectarCargos(e).find((x) => x.cargoId === cargoId)
  if (!cargo) return null
  const aplicaciones = e.pagos
    .filter((p) => p.estado === "registrado")
    .flatMap((p) => p.detalle.filter((l) => l.cargoId === cargoId).map((l) => ({
      pagoId: p.pagoId, numeroRecibo: p.numeroRecibo, fechaPago: p.fechaPago, montoAplicado: l.montoAplicado,
    })))
    .sort((a, b) => a.fechaPago.localeCompare(b.fechaPago))
  return { ...cargo, aplicaciones }
}

export function consultarPagos(e: EstadoDemo, c: Consulta): PagosRespuesta {
  const filtrados = e.pagos
    .filter((p) => !c.conexionId || p.conexionId === Number(c.conexionId))
    .filter((p) => !c.metodo || p.metodo === c.metodo)
    .filter((p) => !c.estado || p.estado === c.estado)
    .filter((p) => !c.estadoVerificacion || p.estadoVerificacion === c.estadoVerificacion)
    .filter((p) => !c.desde || p.fechaPago >= String(c.desde))
    .filter((p) => !c.hasta || p.fechaPago <= String(c.hasta))
    .filter((p) => !c.q || incluye(`${p.numeroRecibo} ${p.conexionCodigo} ${p.abonadoNombre} ${p.referenciaComprobante ?? ""}`, c.q))
    .sort((a, b) => b.fechaPago.localeCompare(a.fechaPago) || b.pagoId - a.pagoId)
  const sinDetalle = cortar(filtrados, c).map(({ detalle: _detalle, ...pago }) => pago)
  return { items: sinDetalle, total: filtrados.length }
}

export const consultarPagoDetalle = (e: EstadoDemo, pagoId: number): PagoDetalle | null => e.pagos.find((p) => p.pagoId === pagoId) ?? null

export function consultarPorVerificar(e: EstadoDemo, c: Consulta): PagosPorVerificarRespuesta {
  const todos = pagosPorVerificar(e).sort((a, b) => a.fechaPago.localeCompare(b.fechaPago) || a.pagoId - b.pagoId)
  const subtotal=(items:typeof todos)=>({cantidad:items.length,total:centavosATexto(sumarDinero(items.map(item=>item.total)))})
  return { items: cortar(todos, c), total: todos.length,resumen:{...subtotal(todos),depositos:subtotal(todos.filter(item=>item.metodo==='deposito')),transferencias:subtotal(todos.filter(item=>item.metodo==='transferencia'))} }
}

export function consultarMorosos(e: EstadoDemo, c: Consulta): MorososRespuesta {
  const filas = morosos(e)
    .filter((m) => !c.candidataSuspension || m.candidataSuspension)
    .filter((m) => !c.sector || m.sector === c.sector)
    .filter((m) => !c.q || incluye(`${m.codigo} ${m.nombreCompleto}`, c.q))
  return {
    items: cortar(filas, c),
    total: filas.length,
    resumen: {
      conexiones: filas.length,
      deudaTotal: aTexto(suma(filas.map((m) => aCentavos(m.deudaTotal)))),
      candidatas: filas.filter((m) => m.candidataSuspension).length,
    },
  }
}

export function consultarSuspensiones(e: EstadoDemo, c: Consulta): SuspensionesRespuesta {
  const filtradas = e.suspensiones
    .filter((s) => !c.conexionId || s.conexionId === Number(c.conexionId))
    .filter((s) => !c.abiertas || s.fechaReconexion === null)
    .sort((a, b) => b.fechaSuspension.localeCompare(a.fechaSuspension) || b.suspensionId - a.suspensionId)
  return { items: cortar(filtradas, c), total: filtradas.length }
}

export function consultarPrevia(e: EstadoDemo, c: Consulta): PreviaRespuesta {
  const periodo = String(c.periodo ?? `${HOY.slice(0, 7)}-01`)
  const existentes = new Set(e.cargos.filter((x) => x.tipo === "mensualidad" && x.periodo === periodo && !x.anulado).map((x) => x.conexionId))
  const filas = e.conexiones
    .filter((x) => x.estado === "activa")
    .map((x) => {
      const abonado = e.abonados.find((a) => a.abonadoId === x.abonadoId)!
      const tipo = tipoTarifaDe(x, abonado)
      const ya = existentes.has(x.conexionId)
      return {
        conexionId: x.conexionId, codigo: x.codigo, abonado: abonado.nombre,
        ubicacion: `${x.direccion} · ${SECTORES.find((s) => s.sectorId === x.sectorId)!.nombre}`, tarifa: tipo.codigo,
        monto: ya ? null : aTexto(tipo.monto), validacion: ya ? ("ya_emitida" as const) : ("lista" as const),
      }
    })
    .filter((x) => !c.validacion || x.validacion === c.validacion)
    .filter((x) => !c.q || incluye(`${x.codigo} ${x.abonado}`, c.q))
  return { items: cortar(filas, c), total: filas.length, resumen: previaMensualidades(e, periodo) }
}

export function consultarConexionesCobro(e: EstadoDemo, c: Consulta): ConexionCobro[] {
  const deudas = new Map(morosos(e).map((m) => [m.conexionId, m]))
  return e.conexiones
    .map((x) => {
      const abonado = e.abonados.find((a) => a.abonadoId === x.abonadoId)!
      const tipo = tipoTarifaDe(x, abonado)
      const deuda = deudas.get(x.conexionId)
      return {
        conexionId: x.conexionId, codigo: x.codigo, abonadoNombre: abonado.nombre, dni: `${abonado.dni.slice(0, 4)}${"•".repeat(9)}`,
        direccion: x.direccion, estado: x.estado, tarifa: tipo.codigo, montoMensual: aTexto(tipo.monto),
        mesesAdeudados: deuda?.mesesAdeudados ?? 0, deudaTotal: deuda?.deudaTotal ?? "0.00",
      }
    })
    .filter((x) => !c.q || incluye(`${x.codigo} ${x.abonadoNombre} ${x.dni}`, c.q))
    .slice(0, Math.min(50, Math.max(1, Number(c.limit ?? 10))))
}
