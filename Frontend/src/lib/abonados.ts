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
