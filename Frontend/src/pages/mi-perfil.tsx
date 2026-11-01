import * as React from "react"
import { CheckIcon, EyeIcon, EyeOffIcon, LockIcon } from "lucide-react"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"

// Datos de ejemplo (mockup)
const PERFIL = {
  nombre: "María Reyes",
  correo: "maria.reyes@juntagc.hn",
  usuario: "m.reyes",
  iniciales: "MR",
  activo: true,
  ultimoAcceso: "08/10/2026 09:14",
  juntas: [
    { nombre: "Gracias a Cristo", iniciales: "GC", rol: "Tesorero" },
    { nombre: "El Mirador", iniciales: "EM", rol: "Fiscal" },
  ],
}

const CAMPOS_PASSWORD = [
  { id: "actual", etiqueta: "Contraseña actual" },
  { id: "nueva", etiqueta: "Nueva contraseña" },
  { id: "confirmar", etiqueta: "Confirmar contraseña" },
] as const

type CampoPassword = (typeof CAMPOS_PASSWORD)[number]["id"]

const PASSWORD_VACIA: Record<CampoPassword, string> = {
  actual: "",
  nueva: "",
  confirmar: "",
}

export default function MiPerfilPage() {
  const [datos, setDatos] = React.useState({
    nombre: PERFIL.nombre,
    correo: PERFIL.correo,
  })
  const [guardados, setGuardados] = React.useState(datos)
  const [password, setPassword] = React.useState(PASSWORD_VACIA)
  const [visibles, setVisibles] = React.useState<Record<CampoPassword, boolean>>({
    actual: false,
    nueva: false,
    confirmar: false,
  })

  const datosModificados =
    datos.nombre !== guardados.nombre || datos.correo !== guardados.correo
  const datosValidos = datos.nombre.trim() !== "" && datos.correo.trim() !== ""

  const noCoinciden =
    password.confirmar !== "" && password.nueva !== password.confirmar
  const passwordValida =
    password.actual !== "" &&
    password.nueva.length >= 8 &&
    password.nueva === password.confirmar

  return (
    <div className="grid gap-6 px-4 lg:grid-cols-3 lg:px-6">
      <Card className="h-fit p-0">
        <CardContent className="p-6">
          <div className="flex flex-col items-center gap-2 text-center">
            <Avatar className="size-20">
              <AvatarFallback className="text-2xl">{PERFIL.iniciales}</AvatarFallback>
            </Avatar>
            <h1 className="text-xl font-semibold">{PERFIL.nombre}</h1>
            <p className="text-sm text-muted-foreground">@{PERFIL.usuario}</p>
            <Badge variant="secondary">{PERFIL.activo ? "Activo" : "Inactivo"}</Badge>
          </div>

          <div className="mt-6 space-y-4">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Último acceso</p>
              <p className="font-medium">{PERFIL.ultimoAcceso}</p>
            </div>

            <Separator />

            <div className="space-y-3">
              <p className="text-sm font-medium">Mis juntas y roles</p>
              {PERFIL.juntas.map((j) => (
                <div key={j.nombre} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar className="size-8">
                      <AvatarFallback className="text-xs">{j.iniciales}</AvatarFallback>
                    </Avatar>
                    <p className="text-sm font-medium">{j.nombre}</p>
                  </div>
                  <Badge variant="secondary">{j.rol}</Badge>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-6 lg:col-span-2">
        <Card className="p-0">
          <CardContent className="p-6">
            <h2 className="mb-4 text-lg font-semibold">Datos personales</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (datosValidos) setGuardados(datos)
              }}
            >
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="nombre">Nombre completo</Label>
                  <Input
                    id="nombre"
                    value={datos.nombre}
                    onChange={(e) => setDatos({ ...datos, nombre: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="correo">Correo</Label>
                  <Input
                    id="correo"
                    type="email"
                    value={datos.correo}
                    onChange={(e) => setDatos({ ...datos, correo: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="usuario">Nombre de usuario</Label>
                  <Input id="usuario" value={PERFIL.usuario} readOnly />
                </div>
              </div>
              <div className="mt-6 flex justify-end">
                <Button type="submit" disabled={!datosModificados || !datosValidos}>
                  <CheckIcon />
                  Guardar datos
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="p-0">
          <CardContent className="p-6">
            <h2 className="mb-4 text-lg font-semibold">Cambiar contraseña</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (passwordValida) setPassword(PASSWORD_VACIA)
              }}
            >
              <div className="grid gap-4 md:grid-cols-2">
                {CAMPOS_PASSWORD.map(({ id, etiqueta }) => (
                  <div key={id} className="space-y-2">
                    <Label htmlFor={id}>{etiqueta}</Label>
                    <InputGroup>
                      <InputGroupInput
                        id={id}
                        type={visibles[id] ? "text" : "password"}
                        autoComplete={id === "actual" ? "current-password" : "new-password"}
                        value={password[id]}
                        onChange={(e) => setPassword({ ...password, [id]: e.target.value })}
                      />
                      <InputGroupAddon align="inline-end">
                        <InputGroupButton
                          size="icon-xs"
                          aria-label={visibles[id] ? "Ocultar contraseña" : "Mostrar contraseña"}
                          onClick={() => setVisibles({ ...visibles, [id]: !visibles[id] })}
                        >
                          {visibles[id] ? <EyeOffIcon /> : <EyeIcon />}
                        </InputGroupButton>
                      </InputGroupAddon>
                    </InputGroup>
                  </div>
                ))}
              </div>
              {noCoinciden && (
                <p className="mt-4 text-sm text-destructive">
                  La nueva contraseña y su confirmación no coinciden.
                </p>
              )}
              <div className="mt-6 flex justify-end">
                <Button type="submit" disabled={!passwordValida}>
                  <LockIcon />
                  Actualizar contraseña
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
