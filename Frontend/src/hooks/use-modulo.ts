import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react"
import type { z } from "zod"

import { useAuth } from "@/components/auth-provider"
import { api } from "@/lib/api"
import {
  conQuery, DEMO_PERMITIDA, invalidarModulos, moduloAusente, useRevisionModulos, type AlmacenDemo, type Consulta,
} from "@/lib/modulos/fuente"

type Origen = "api" | "demo" | "no-disponible" | "error"
type Resultado<T> = { key: string; origen: Origen; data: T | null; error: string | null }

const sinSuscripcion = () => () => {}

/** Fuente de demostración de un módulo: el estado base en memoria y cómo proyectarlo a la forma del contrato. */
export type FuenteDemo<E, T> = { almacen: AlmacenDemo<E> | null; proyectar: (estado: E, consulta: Consulta) => T }

/**
 * Lee un módulo del backend validando la respuesta con su esquema (contrato v1).
 * Si la ruta aún no existe y estamos en desarrollo, usa la demostración; fuera de desarrollo
 * informa «no disponible». Los demás errores se muestran como error y nunca se tapan con datos falsos.
 * `fuente.proyectar` debe ser una función estable (declarada fuera del componente).
 * Al cambiar filtros o de página conserva la lista anterior (`actualizando`); al cambiar de junta o de cuenta la descarta (V14).
 */
export function useModulo<T, E>({ path, consulta, identityKey, schema, fuente }: {
  path: string | null
  consulta?: Consulta
  identityKey: string
  schema: z.ZodType<T>
  fuente: FuenteDemo<E, T>
}) {
  const { almacen, proyectar } = fuente
  const revision = useRevisionModulos()
  const consultaKey = JSON.stringify(consulta ?? {})
  const consultaVigente = useMemo(() => JSON.parse(consultaKey) as Consulta, [consultaKey])
  const url = path === null ? null : conQuery(path, consultaVigente)
  const [version, setVersion] = useState(0)
  const key = `${identityKey}:${url}:${version}:${revision}`
  const [resultado, setResultado] = useState<Resultado<T>>({ key: "", origen: "api", data: null, error: null })
  const [ultimo, setUltimo] = useState<{ identityKey: string; data: T } | null>(null)
  useEffect(() => {
    if (!url) return
    const controller = new AbortController()
    api<unknown>(url, { signal: controller.signal })
      .then((crudo) => {
        if (controller.signal.aborted) return
        const valido = schema.safeParse(crudo)
        if (valido.success) {
          setResultado({ key, origen: "api", data: valido.data, error: null })
          setUltimo({ identityKey, data: valido.data })
        } else {
          setResultado({ key, origen: "error", data: null, error: "La respuesta del servidor no cumple el contrato acordado." })
        }
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        if (moduloAusente(error)) {
          setResultado({ key, origen: DEMO_PERMITIDA && almacen ? "demo" : "no-disponible", data: null, error: null })
        } else {
          setResultado({ key, origen: "error", data: null, error: error instanceof Error ? error.message : "Error inesperado" })
        }
      })
    return () => controller.abort()
  }, [url, key, schema, almacen, identityKey])
  const estadoDemo = useSyncExternalStore(almacen?.suscribir ?? sinSuscripcion, () => (almacen ? almacen.leer(identityKey) : null))
  const datosDemo = useMemo(() => (estadoDemo ? proyectar(estadoDemo, consultaVigente) : null), [estadoDemo, proyectar, consultaVigente])
  const reload = useCallback(() => setVersion((actual) => actual + 1), [])
  const vigente = url === null ? null : resultado.key === key ? resultado : undefined
  const previo = ultimo && ultimo.identityKey === identityKey ? ultimo.data : null
  const enCurso = url !== null && vigente === undefined
  const origen: Origen | "cargando" | "sin-acceso" = url === null ? "sin-acceso" : vigente ? vigente.origen : previo ? "api" : "cargando"
  return {
    origen,
    esDemo: origen === "demo",
    cargando: origen === "cargando",
    /** Hay una lista anterior en pantalla mientras llega la nueva. */
    actualizando: enCurso && previo !== null,
    error: vigente?.error ?? null,
    data: origen === "demo" ? datosDemo : (vigente?.data ?? (enCurso ? previo : null)),
    /** Estado base de la demostración, para operar sobre él. Solo tiene valor en demostración. */
    estadoDemo: origen === "demo" ? estadoDemo : null,
    reload,
  }
}

/** Atajo para recursos de la junta activa: `/juntas/:juntaId{sub}` si la cuenta tiene el permiso. */
export function useModuloJunta<T, E>({ permiso, sub, consulta, schema, fuente }: {
  permiso: string
  sub: string
  consulta?: Consulta
  schema: z.ZodType<T>
  fuente: FuenteDemo<E, T>
}) {
  const auth = useAuth()
  const path = auth.juntaId && auth.can(permiso) ? `/juntas/${auth.juntaId}${sub}` : null
  return useModulo({ path, consulta, identityKey: `${auth.identityKey}:${auth.juntaId}`, schema, fuente })
}

/**
 * Escritura de la junta activa. Con el backend real envía la petición y, si prospera, refresca las listas;
 * en demostración aplica la operación sobre la copia en memoria (nunca se envía al servidor). Si no procede, lanza Error con la causa.
 */
export function useAccionJunta<E>(almacen: AlmacenDemo<E> | null) {
  const auth = useAuth()
  const identityKey = `${auth.identityKey}:${auth.juntaId}`
  return useCallback(async <R,>(opciones: {
    /** Petición real; solo se invoca fuera de demostración. */
    real: (base: string) => Promise<R>
    /** Operación equivalente sobre el estado de demostración. */
    demo?: (estado: E) => { estado: E; resultado: R }
    esDemo: boolean
  }): Promise<R> => {
    if (!auth.juntaId) throw new Error("Seleccioná una junta")
    if (opciones.esDemo) {
      if (!almacen || !opciones.demo) throw new Error("La demostración no está disponible")
      const aplicado = opciones.demo(almacen.leer(identityKey))
      almacen.actualizar(identityKey, () => aplicado.estado)
      invalidarModulos()
      return aplicado.resultado
    }
    const resultado = await opciones.real(`/juntas/${auth.juntaId}`)
    invalidarModulos()
    return resultado
  }, [auth.juntaId, almacen, identityKey])
}
