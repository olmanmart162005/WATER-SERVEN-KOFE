export type Abonado = {
  id: string
  nombre: string
  dni: string
  telefono: string
  correo: string
  terceraEdad: boolean
  activo: boolean
  /** fecha ISO (AAAA-MM-DD) */
  fichaCreada: string
  conexiones: number
}

export const ESTADOS_CONEXION = ["Activa", "Suspendida", "En trámite", "Inactiva"] as const
export type EstadoConexion = (typeof ESTADOS_CONEXION)[number]

export type Conexion = {
  id: string
  codigo: string
  abonadoId: string
  calleId: string
  tipoId: string
  estado: EstadoConexion
  /** fecha ISO (AAAA-MM-DD) */
  fechaAlta: string
  observaciones: string
}

export type CambioEstado = {
  id: string
  conexionId: string
  /** fecha y hora ISO local (AAAA-MM-DDTHH:MM) */
  fecha: string
  usuario: string
  de: EstadoConexion
  a: EstadoConexion
  motivo: string
}

export const TIPOS_RECLAMO = ["Reclamo", "Solicitud", "Consulta"] as const
export type TipoReclamo = (typeof TIPOS_RECLAMO)[number]

/** Ciclo de un reclamo: solo avanza en este orden */
export const ESTADOS_RECLAMO = ["Abierto", "En proceso", "Resuelto", "Cerrado"] as const
export type EstadoReclamo = (typeof ESTADOS_RECLAMO)[number]

export type Reclamo = {
  id: string
  /** null = reclamo sin conexión asociada */
  conexionId: string | null
  /** fecha ISO (AAAA-MM-DD) */
  fecha: string
  tipo: TipoReclamo
  descripcion: string
  estado: EstadoReclamo
  respuesta: string
  /** vistas previas de las fotos adjuntas (no se guardan en ningún servidor) */
  fotos: string[]
}

export type Asistencia = {
  id: string
  conexionId: string
  /** fecha ISO de la asamblea */
  fecha: string
  resultado: "Asistió" | "Inasistencia"
  metodo: "QR" | "Manual" | null
  /** número de llegada; null si no asistió */
  llegada: number | null
  /** quién asistió: el abonado o un representante; vacío si no asistió */
  asistente: string
  /** multa generada por la inasistencia (ya aparece como cargo en el estado de cuenta) */
  multa: number | null
}

export const TIPOS_TALONARIO = ["Entrega", "Pendiente", "Reposición"] as const
export type TipoTalonario = (typeof TIPOS_TALONARIO)[number]

export type Talonario = {
  id: string
  conexionId: string
  anio: number
  /** fecha ISO; null = aún no entregado */
  entrega: string | null
  tipo: TipoTalonario
  observaciones: string
}

export const ABONADO_VACIO: Omit<Abonado, "id"> = {
  nombre: "",
  dni: "",
  telefono: "",
  correo: "",
  terceraEdad: false,
  activo: true,
  fichaCreada: "",
  conexiones: 0,
}

/** DNI parcialmente oculto: solo se ve el prefijo del departamento */
export const enmascararDni = (dni: string) =>
  dni ? `${dni.slice(0, 4)}-••••-•••••` : "—"

/** Teléfono parcialmente oculto: solo se ven los 2 últimos dígitos */
export const enmascararTelefono = (telefono: string) =>
  telefono ? `••••-••${telefono.slice(-2)}` : "—"

export const iniciales = (nombre: string) =>
  nombre
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()
