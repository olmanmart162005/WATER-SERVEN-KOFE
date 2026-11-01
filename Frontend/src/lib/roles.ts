export const MODULOS = [
  "Abonados",
  "Cobros y pagos",
  "Servicio",
  "Asambleas",
  "Finanzas",
  "Operación",
  "Reportes",
  "Configuración",
  "Catálogos",
  "Usuarios",
  "Roles y permisos",
  "Bitácora",
] as const

export const ACCIONES = ["ver", "crear", "editar", "eliminar"] as const

export type Modulo = (typeof MODULOS)[number]
export type Accion = (typeof ACCIONES)[number]

export type Rol = {
  id: string
  nombre: string
  descripcion: string
  permisos: Partial<Record<Modulo, Accion[]>>
}

export const ROL_VACIO: Omit<Rol, "id"> = {
  nombre: "",
  descripcion: "",
  permisos: {},
}

const todo: Accion[] = [...ACCIONES]
const solo = (...acciones: Accion[]) => acciones

// Datos de ejemplo (mockup)
export const ROLES_INICIALES: Rol[] = [
  {
    id: "1",
    nombre: "Administrador de junta",
    descripcion: "Gestiona toda la configuración y operación de la junta.",
    permisos: Object.fromEntries(MODULOS.map((m) => [m, todo])),
  },
  {
    id: "2",
    nombre: "Tesorero",
    descripcion: "Administra cobros, pagos y finanzas de la junta.",
    permisos: {
      Abonados: solo("ver"),
      "Cobros y pagos": todo,
      Finanzas: todo,
      Reportes: solo("ver"),
      Bitácora: solo("ver"),
    },
  },
  {
    id: "3",
    nombre: "Fiscal",
    descripcion: "Supervisa la gestión de la junta sin modificar datos.",
    permisos: {
      Abonados: solo("ver"),
      "Cobros y pagos": solo("ver"),
      Asambleas: solo("ver"),
      Finanzas: solo("ver"),
      Reportes: solo("ver"),
      Bitácora: solo("ver"),
    },
  },
  {
    id: "4",
    nombre: "Operador",
    descripcion: "Atiende abonados y el servicio de agua en el día a día.",
    permisos: {
      Abonados: solo("ver", "crear", "editar"),
      Servicio: solo("ver", "crear", "editar"),
      Operación: todo,
    },
  },
]
