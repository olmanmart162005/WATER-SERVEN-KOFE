import * as React from "react"

import { useBitacora } from "@/components/bitacora-provider"
import {
  ABONADOS_INICIALES,
  ASISTENCIAS_INICIALES,
  CONEXIONES_INICIALES,
  HISTORIAL_INICIAL,
  RECLAMOS_INICIALES,
  TALONARIOS_INICIALES,
  type Abonado,
  type Asistencia,
  type CambioEstado,
  type Conexion,
  type EstadoConexion,
  type Reclamo,
  type Talonario,
} from "@/lib/abonados"
import { moneda } from "@/lib/catalogos"
import {
  CARGOS_INICIALES,
  PAGOS_INICIALES,
  resumenDeCuenta,
  type Cargo,
  type NuevoPago,
  type Pago,
} from "@/lib/cuenta"

type AbonadosContextValue = {
  abonados: Abonado[]
  conexiones: Conexion[]
  talonarios: Talonario[]
  cargos: Cargo[]
  pagos: Pago[]
  asistencias: Asistencia[]
  historial: CambioEstado[]
  reclamos: Reclamo[]
  /** Crea el abonado o, si ya existe, lo reemplaza */
  guardarAbonado: (abonado: Abonado) => void
  /** Crea una conexión y suma una conexión al abonado */
  crearConexion: (conexion: Conexion) => void
  /** Reemplaza los datos de una conexión existente */
  editarConexion: (conexion: Conexion) => void
  /** Registra una entrega o reposición; una entrega completa el talonario pendiente de esa conexión y año */
  registrarTalonario: (talonario: Omit<Talonario, "id">) => void
  /** Crea el reclamo o, si ya existe, lo reemplaza */
  guardarReclamo: (reclamo: Reclamo) => void
  /** Cambia el estado de la conexión, lo anota en el historial y, si se pide, genera un cargo */
  cambiarEstado: (cambio: {
    conexionId: string
    a: EstadoConexion
    motivo: string
    usuario: string
    cargo?: { concepto: string; monto: number }
  }) => void
  /** Registra el pago y descuenta de cada cargo el monto aplicado */
  registrarPago: (pago: NuevoPago) => void
  /** Cargos, pagos y totales de una conexión (el saldo se calcula desde los cargos) */
  cuentaDe: (conexionId: string) => {
    cargos: Cargo[]
    pagos: Pago[]
    cargado: number
    pagado: number
    saldo: number
    ultimoPago: string | null
  }
}

const AbonadosContext = React.createContext<AbonadosContextValue | null>(null)

const dos = (n: number) => String(n).padStart(2, "0")
const corto = (id: string) => `#${id.slice(0, 4)}`

export function AbonadosProvider({ children }: { children: React.ReactNode }) {
  const { registrar } = useBitacora()
  const [abonados, setAbonados] = React.useState<Abonado[]>(ABONADOS_INICIALES)
  const [conexiones, setConexiones] = React.useState<Conexion[]>(CONEXIONES_INICIALES)
  const [talonarios, setTalonarios] = React.useState<Talonario[]>(TALONARIOS_INICIALES)
  const [cargos, setCargos] = React.useState<Cargo[]>(CARGOS_INICIALES)
  const [pagos, setPagos] = React.useState<Pago[]>(PAGOS_INICIALES)
  const [historial, setHistorial] = React.useState<CambioEstado[]>(HISTORIAL_INICIAL)
  const [asistencias] = React.useState<Asistencia[]>(ASISTENCIAS_INICIALES)
  const [reclamos, setReclamos] = React.useState<Reclamo[]>(RECLAMOS_INICIALES)

  const value = React.useMemo<AbonadosContextValue>(() => {
    const codigoDe = (conexionId: string | null) =>
      conexiones.find((c) => c.id === conexionId)?.codigo ?? null

    return {
      abonados,
      conexiones,
      talonarios,
      cargos,
      pagos,
      asistencias,
      historial,
      reclamos,

      guardarAbonado: (abonado) => {
        const existe = abonados.some((a) => a.id === abonado.id)
        setAbonados((prev) =>
          existe ? prev.map((a) => (a.id === abonado.id ? abonado : a)) : [...prev, abonado]
        )
        registrar({
          accion: existe ? "UPDATE" : "INSERT",
          tabla: "abonados",
          registro: corto(abonado.id),
          detalle: `abonado: ${abonado.nombre}`,
        })
      },

      crearConexion: (conexion) => {
        setConexiones((prev) => [...prev, conexion])
        setAbonados((prev) =>
          prev.map((a) =>
            a.id === conexion.abonadoId ? { ...a, conexiones: a.conexiones + 1 } : a
          )
        )
        registrar({
          accion: "INSERT",
          tabla: "conexiones",
          registro: conexion.codigo,
          detalle: `estado: ${conexion.estado}`,
        })
      },

      editarConexion: (conexion) => {
        setConexiones((prev) => prev.map((c) => (c.id === conexion.id ? conexion : c)))
        registrar({
          accion: "UPDATE",
          tabla: "conexiones",
          registro: conexion.codigo,
          detalle: "datos de la conexión modificados",
        })
      },

      registrarTalonario: (nuevo) => {
        setTalonarios((prev) => {
          const pendiente = prev.find(
            (t) =>
              t.conexionId === nuevo.conexionId && t.anio === nuevo.anio && t.tipo === "Pendiente"
          )
          return nuevo.tipo === "Entrega" && pendiente
            ? prev.map((t) => (t.id === pendiente.id ? { ...t, ...nuevo } : t))
            : [...prev, { ...nuevo, id: crypto.randomUUID() }]
        })
        registrar({
          accion: "INSERT",
          tabla: "talonarios",
          registro: codigoDe(nuevo.conexionId),
          detalle: `tipo: ${nuevo.tipo}\naño: ${nuevo.anio}${
            nuevo.observaciones ? `\nobservaciones: ${nuevo.observaciones}` : ""
          }`,
        })
      },

      guardarReclamo: (reclamo) => {
        const anterior = reclamos.find((r) => r.id === reclamo.id)
        setReclamos((prev) =>
          anterior ? prev.map((r) => (r.id === reclamo.id ? reclamo : r)) : [...prev, reclamo]
        )
        registrar({
          accion: anterior ? "UPDATE" : "INSERT",
          tabla: "reclamos",
          registro: corto(reclamo.id),
          detalle: anterior
            ? `estado: ${anterior.estado} → ${reclamo.estado}`
            : `${reclamo.tipo}: ${reclamo.descripcion}`,
        })
      },

      cambiarEstado: ({ conexionId, a, motivo, usuario, cargo }) => {
        const conexion = conexiones.find((c) => c.id === conexionId)
        if (!conexion || conexion.estado === a) return
        const ahora = new Date()
        const hoy = `${ahora.getFullYear()}-${dos(ahora.getMonth() + 1)}-${dos(ahora.getDate())}`
        setHistorial((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            conexionId,
            fecha: `${hoy}T${dos(ahora.getHours())}:${dos(ahora.getMinutes())}`,
            usuario,
            de: conexion.estado,
            a,
            motivo,
          },
        ])
        setConexiones((prev) => prev.map((c) => (c.id === conexionId ? { ...c, estado: a } : c)))
        if (cargo) {
          setCargos((prev) => [
            ...prev,
            {
              id: crypto.randomUUID(),
              conexionId,
              concepto: cargo.concepto,
              emision: hoy,
              vence: hoy,
              monto: cargo.monto,
              saldo: cargo.monto,
            },
          ])
        }
        registrar({
          accion: a === "Suspendida" ? "SUSPENDER" : "UPDATE",
          tabla: "conexiones",
          registro: conexion.codigo,
          detalle: `estado: ${conexion.estado} → ${a}\nmotivo: ${motivo}${
            cargo ? `\ncargo generado: ${cargo.concepto} ${moneda(cargo.monto)}` : ""
          }`,
        })
      },

      registrarPago: (nuevo) => {
        const total = nuevo.aplicaciones.reduce((suma, a) => suma + a.monto, 0)
        setPagos((prev) => [
          ...prev,
          { ...nuevo, id: crypto.randomUUID(), total, estado: "Válido" },
        ])
        setCargos((prev) =>
          prev.map((c) => {
            const aplicado = nuevo.aplicaciones.find((a) => a.cargoId === c.id)
            return aplicado ? { ...c, saldo: Math.max(0, c.saldo - aplicado.monto) } : c
          })
        )
        registrar({
          accion: "INSERT",
          tabla: "pagos",
          registro: codigoDe(nuevo.conexionId),
          detalle: `método: ${nuevo.metodo}\ntotal: ${moneda(total)}\ncargos pagados: ${
            nuevo.aplicaciones.length
          }`,
        })
      },

      cuentaDe: (conexionId) => {
        const delaConexion = cargos.filter((c) => c.conexionId === conexionId)
        const pagosConexion = pagos.filter((p) => p.conexionId === conexionId)
        return {
          cargos: delaConexion,
          pagos: pagosConexion,
          ...resumenDeCuenta(delaConexion, pagosConexion),
        }
      },
    }
  }, [abonados, conexiones, talonarios, cargos, pagos, historial, reclamos, asistencias, registrar])

  return <AbonadosContext.Provider value={value}>{children}</AbonadosContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAbonados() {
  const ctx = React.useContext(AbonadosContext)
  if (!ctx) throw new Error("useAbonados debe usarse dentro de AbonadosProvider")
  return ctx
}
