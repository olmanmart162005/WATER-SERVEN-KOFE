export type AccionBitacora =
  | "INSERT"
  | "UPDATE"
  | "ANULAR"
  | "SUSPENDER"
  | "LOGIN"

export type RegistroBitacora = {
  id: string
  fecha: Date
  usuario: string
  rol: string
  accion: AccionBitacora
  /** tabla afectada; null en acciones sin tabla (LOGIN) */
  tabla: string | null
  registro: string | null
  ip: string
  detalle: string
}

// Datos de ejemplo (mockup). Los primeros 6 registros salen del diseño.
export const BITACORA_INICIAL: RegistroBitacora[] = [
  {
    id: "1",
    fecha: new Date(2026, 9, 8, 9, 14),
    usuario: "m.reyes",
    rol: "Tesorero",
    accion: "ANULAR",
    tabla: "pagos",
    registro: "#1042",
    ip: "192.168.1.24",
    detalle: "estado: PAGADO → ANULADO\nmotivo: Depósito duplicado",
  },
  {
    id: "2",
    fecha: new Date(2026, 9, 8, 9, 2),
    usuario: "m.reyes",
    rol: "Tesorero",
    accion: "INSERT",
    tabla: "pagos",
    registro: "#1041",
    ip: "192.168.1.24",
    detalle: "conexión: A0001\nmétodo: Efectivo\ntotal: L 85.00",
  },
  {
    id: "3",
    fecha: new Date(2026, 9, 8, 8, 55),
    usuario: "j.ordonez",
    rol: "Operador",
    accion: "LOGIN",
    tabla: null,
    registro: null,
    ip: "192.168.1.31",
    detalle: "inicio de sesión correcto",
  },
  {
    id: "4",
    fecha: new Date(2026, 9, 7, 17, 30),
    usuario: "c.mejia",
    rol: "Administrador de junta",
    accion: "UPDATE",
    tabla: "tarifas",
    registro: "#4",
    ip: "192.168.1.12",
    detalle: "monto: L 100.00 → L 110.00",
  },
  {
    id: "5",
    fecha: new Date(2026, 9, 7, 16, 48),
    usuario: "a.flores",
    rol: "Fiscal",
    accion: "INSERT",
    tabla: "asambleas",
    registro: "#9",
    ip: "192.168.1.40",
    detalle: "asamblea ordinaria registrada",
  },
  {
    id: "6",
    fecha: new Date(2026, 9, 6, 10, 12),
    usuario: "c.mejia",
    rol: "Administrador de junta",
    accion: "SUSPENDER",
    tabla: "conexiones",
    registro: "#218",
    ip: "192.168.1.12",
    detalle: "estado: ACTIVA → SUSPENDIDA\nmotivo: 3 meses de mora",
  },
]
