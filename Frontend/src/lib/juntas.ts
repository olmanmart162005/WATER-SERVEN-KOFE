export type TipoTarifa = { nombre: string; monto: string }

export type Junta = {
  id: string
  estado: "activa" | "inactiva"
  // Paso 1: datos de la junta
  nombre: string
  departamento: string
  municipio: string
  // Paso 2: parámetros de cobro y servicio
  mesesMora: string
  diaVencimiento: string
  moneda: string
  costoReconexion: string
  costoPegue: string
  multaInasistencia: string
  reposicionTalonario: string
  // Paso 3: tarifas y catálogos
  tarifas: TipoTarifa[]
  sectores: string[]
  // Paso 4: administrador de la junta
  adminNombre: string
  adminCorreo: string
  adminUsuario: string
  adminPassword: string
  pedirCambioPassword: boolean
}

export const MONEDAS = [
  { value: "HNL", label: "HNL · Lempira" },
  { value: "USD", label: "USD · Dólar" },
]

// Categorías financieras sugeridas por el sistema (9 en total)
export const CATEGORIAS_FINANCIERAS = {
  ingresos: [
    "Mensualidades",
    "Reconexiones",
    "Pegues",
    "Multas de asamblea",
    "Otros ingresos",
  ],
  gastos: ["Mantenimiento", "Energía eléctrica", "Materiales", "Otros gastos"],
}

// Valores sugeridos (editables) al crear una junta
export const JUNTA_VACIA: Omit<Junta, "id"> = {
  estado: "activa",
  nombre: "",
  departamento: "",
  municipio: "",
  mesesMora: "3",
  diaVencimiento: "30",
  moneda: "HNL",
  costoReconexion: "200.00",
  costoPegue: "6800.00",
  multaInasistencia: "50.00",
  reposicionTalonario: "50.00",
  tarifas: [
    { nombre: "General", monto: "110.00" },
    { nombre: "Tercera edad", monto: "85.00" },
  ],
  sectores: ["Sector 1", "Sector 2", "Sector 3"],
  adminNombre: "",
  adminCorreo: "",
  adminUsuario: "",
  adminPassword: "",
  pedirCambioPassword: true,
}

// Datos de ejemplo (mockup)
export const JUNTAS_INICIALES: Junta[] = [
  {
    ...JUNTA_VACIA,
    id: "1",
    nombre: "J.A.A.P.S. Colonia Gracias a Cristo",
    departamento: "Choluteca",
    municipio: "Choluteca",
    adminNombre: "Carlos Mejía",
    adminCorreo: "carlos.mejia@correo.hn",
    adminUsuario: "c.mejia",
    pedirCambioPassword: false,
  },
  {
    ...JUNTA_VACIA,
    id: "2",
    nombre: "Junta de Agua El Mirador",
    departamento: "Choluteca",
    municipio: "San Marcos de Colón",
    adminNombre: "Administrador El Mirador",
    adminCorreo: "admin.mirador@correo.hn",
    adminUsuario: "admin.mirador",
    pedirCambioPassword: false,
  },
  {
    ...JUNTA_VACIA,
    id: "3",
    estado: "inactiva",
    nombre: "Junta de Agua Villa Nueva",
    departamento: "Choluteca",
    municipio: "Choluteca",
    adminNombre: "Administrador Villa Nueva",
    adminCorreo: "admin.villanueva@correo.hn",
    adminUsuario: "admin.villanueva",
    pedirCambioPassword: false,
  },
]
