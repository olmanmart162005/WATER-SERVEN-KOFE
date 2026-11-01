export type Usuario = {
  id: string
  nombre: string
  correo: string
  usuario: string
  /** id del rol (ver src/lib/roles.ts) */
  rolId: string
  activo: boolean
  password: string
  pedirCambioPassword: boolean
}

export const USUARIO_VACIO: Omit<Usuario, "id"> = {
  nombre: "",
  correo: "",
  usuario: "",
  rolId: "4",
  activo: true,
  password: "",
  pedirCambioPassword: true,
}

// Datos de ejemplo (mockup)
export const USUARIOS_INICIALES: Usuario[] = [
  {
    ...USUARIO_VACIO,
    id: "1",
    nombre: "Carlos Mejía",
    correo: "carlos.mejia@correo.hn",
    usuario: "c.mejia",
    rolId: "1",
    pedirCambioPassword: false,
  },
  {
    ...USUARIO_VACIO,
    id: "2",
    nombre: "María Reyes",
    correo: "maria.reyes@correo.hn",
    usuario: "m.reyes",
    rolId: "2",
    pedirCambioPassword: false,
  },
  {
    ...USUARIO_VACIO,
    id: "3",
    nombre: "Ana Pineda",
    correo: "ana.pineda@correo.hn",
    usuario: "a.pineda",
    rolId: "3",
    pedirCambioPassword: false,
  },
  {
    ...USUARIO_VACIO,
    id: "4",
    nombre: "Luis Banegas",
    correo: "luis.banegas@correo.hn",
    usuario: "l.banegas",
    rolId: "4",
    activo: false,
    pedirCambioPassword: false,
  },
]
