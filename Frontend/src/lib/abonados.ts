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

// Datos de ejemplo (mockup)
export const ABONADOS_INICIALES: Abonado[] = [
  { id: "a1", nombre: "Marta Lizeth Zelaya", dni: "0801-1985-12334", telefono: "9812-3434", correo: "marta.zelaya@correo.hn", terceraEdad: false, activo: true, fichaCreada: "2026-01-12", conexiones: 2 },
  { id: "a2", nombre: "Rigoberto Mendoza", dni: "0801-1948-04508", telefono: "9456-1208", correo: "", terceraEdad: true, activo: true, fichaCreada: "2026-01-12", conexiones: 1 },
  { id: "a3", nombre: "Dolores Banegas", dni: "0801-1951-22171", telefono: "9701-4571", correo: "", terceraEdad: true, activo: true, fichaCreada: "2026-01-12", conexiones: 1 },
  { id: "a4", nombre: "Carlos Euceda", dni: "0801-1990-30815", telefono: "9988-7715", correo: "carlos.euceda@correo.hn", terceraEdad: false, activo: true, fichaCreada: "2026-01-12", conexiones: 1 },
  { id: "a5", nombre: "Sonia Pineda", dni: "0801-1979-08162", telefono: "9345-6262", correo: "", terceraEdad: false, activo: false, fichaCreada: "2026-01-12", conexiones: 3 },
]

export const CONEXIONES_INICIALES: Conexion[] = [
  { id: "x1", codigo: "A0001", abonadoId: "a2", calleId: "c1", tipoId: "t2", estado: "Activa", fechaAlta: "2023-05-10", observaciones: "" },
  { id: "x2", codigo: "A0009", abonadoId: "a1", calleId: "c2", tipoId: "t1", estado: "Activa", fechaAlta: "2023-01-12", observaciones: "Conexión de vivienda. Sin observaciones adicionales." },
  { id: "x3", codigo: "A0021", abonadoId: "a3", calleId: "c4", tipoId: "t2", estado: "Suspendida", fechaAlta: "2022-08-03", observaciones: "" },
  { id: "x4", codigo: "A0034", abonadoId: "a4", calleId: "c1", tipoId: "t3", estado: "En trámite", fechaAlta: "2026-09-20", observaciones: "" },
  { id: "x5", codigo: "A0040", abonadoId: "a5", calleId: "c2", tipoId: "t1", estado: "Inactiva", fechaAlta: "2021-11-15", observaciones: "" },
]

export const TALONARIOS_INICIALES: Talonario[] = [
  { id: "n1", conexionId: "x2", anio: 2026, entrega: "2026-01-08", tipo: "Entrega", observaciones: "" },
  { id: "n2", conexionId: "x3", anio: 2026, entrega: null, tipo: "Pendiente", observaciones: "" },
  { id: "n3", conexionId: "x1", anio: 2026, entrega: "2026-03-19", tipo: "Reposición", observaciones: "Extravío" },
  { id: "n4", conexionId: "x4", anio: 2026, entrega: null, tipo: "Pendiente", observaciones: "" },
]

export const HISTORIAL_INICIAL: CambioEstado[] = [
  { id: "h1", conexionId: "x2", fecha: "2026-09-15T08:30", usuario: "m.reyes", de: "Suspendida", a: "Activa", motivo: "Reconexión pagada" },
  { id: "h2", conexionId: "x2", fecha: "2026-06-02T10:05", usuario: "c.mejia", de: "Activa", a: "Suspendida", motivo: "Mora de 3 meses" },
  { id: "h3", conexionId: "x2", fecha: "2024-03-18T14:20", usuario: "c.mejia", de: "Inactiva", a: "Activa", motivo: "Reactivación del servicio" },
  { id: "h4", conexionId: "x2", fecha: "2023-01-12T09:00", usuario: "j.ordonez", de: "En trámite", a: "Activa", motivo: "Pegue instalado" },
  { id: "h5", conexionId: "x3", fecha: "2026-10-02T09:40", usuario: "c.mejia", de: "Activa", a: "Suspendida", motivo: "Mora de 3 meses" },
]

export const RECLAMOS_INICIALES: Reclamo[] = [
  { id: "r1", conexionId: "x2", fecha: "2026-10-21", tipo: "Reclamo", descripcion: "Falta de agua en la mañana", estado: "Abierto", respuesta: "", fotos: [] },
  { id: "r2", conexionId: "x2", fecha: "2026-09-03", tipo: "Solicitud", descripcion: "Cambio de llave de paso", estado: "En proceso", respuesta: "", fotos: [] },
  { id: "r3", conexionId: "x2", fecha: "2026-07-15", tipo: "Consulta", descripcion: "Saldo pendiente de la cuenta", estado: "Resuelto", respuesta: "Se informó al abonado el saldo pendiente y el detalle de los cargos.", fotos: [] },
  { id: "r4", conexionId: "x2", fecha: "2026-02-08", tipo: "Reclamo", descripcion: "Fuga frente a la vivienda", estado: "Cerrado", respuesta: "La tubería se reparó el mismo día del reporte.", fotos: [] },
]

export const ASISTENCIAS_INICIALES: Asistencia[] = [
  { id: "s1", conexionId: "x2", fecha: "2026-09-12", resultado: "Inasistencia", metodo: null, llegada: null, asistente: "", multa: 50 },
  { id: "s2", conexionId: "x2", fecha: "2026-06-06", resultado: "Asistió", metodo: "QR", llegada: 41, asistente: "Marta Lizeth Zelaya", multa: null },
  { id: "s3", conexionId: "x2", fecha: "2026-03-14", resultado: "Asistió", metodo: "Manual", llegada: 63, asistente: "Representante: Luis Zelaya", multa: null },
  { id: "s4", conexionId: "x2", fecha: "2025-12-12", resultado: "Asistió", metodo: "Manual", llegada: 60, asistente: "Marta Lizeth Zelaya", multa: null },
  { id: "s5", conexionId: "x2", fecha: "2025-09-20", resultado: "Asistió", metodo: "Manual", llegada: 58, asistente: "Marta Lizeth Zelaya", multa: null },
]
