import * as React from "react"
import { CheckIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { useRoles } from "@/components/roles-provider"
import { USUARIO_VACIO, type Usuario } from "@/lib/usuarios"

type Form = Omit<Usuario, "id">

function Formulario({
  usuario,
  onGuardar,
  onCancelar,
}: {
  usuario: Usuario | null
  onGuardar: (usuario: Usuario) => void
  onCancelar: () => void
}) {
  const { roles } = useRoles()
  const esNuevo = usuario === null
  const [form, setForm] = React.useState<Form>(() => {
    const { id: _id, ...datos } = usuario ?? { id: "", ...USUARIO_VACIO }
    return datos
  })

  const set = <K extends keyof Form>(campo: K, valor: Form[K]) =>
    setForm((f) => ({ ...f, [campo]: valor }))

  const valido =
    [form.nombre, form.correo, form.usuario].every((v) => v.trim() !== "") &&
    (!esNuevo || form.password.trim() !== "")

  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(e) => {
        e.preventDefault()
        if (valido) onGuardar({ ...form, id: usuario?.id ?? crypto.randomUUID() })
      }}
    >
      <div className="flex-1 overflow-y-auto px-4 pb-4">
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="nombre">Nombre completo *</FieldLabel>
            <Input
              id="nombre"
              value={form.nombre}
              onChange={(e) => set("nombre", e.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="correo">Correo *</FieldLabel>
            <Input
              id="correo"
              type="email"
              placeholder="correo@ejemplo.hn"
              value={form.correo}
              onChange={(e) => set("correo", e.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="usuario">Nombre de usuario *</FieldLabel>
            <Input
              id="usuario"
              value={form.usuario}
              onChange={(e) => set("usuario", e.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="rol">Rol *</FieldLabel>
            <Select value={form.rolId} onValueChange={(v) => set("rolId", v)}>
              <SelectTrigger id="rol">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {roles.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field>
            <FieldLabel htmlFor="password">
              Contraseña temporal {esNuevo && "*"}
            </FieldLabel>
            <Input
              id="password"
              type="password"
              placeholder={esNuevo ? undefined : "Dejar vacío para no cambiarla"}
              value={form.password}
              onChange={(e) => set("password", e.target.value)}
            />
          </Field>
          <Field orientation="horizontal">
            <Checkbox
              id="pedirCambio"
              checked={form.pedirCambioPassword}
              onCheckedChange={(v) => set("pedirCambioPassword", v === true)}
            />
            <FieldLabel htmlFor="pedirCambio">
              Pedir cambio de contraseña en el primer ingreso
            </FieldLabel>
          </Field>
          <Field orientation="horizontal">
            <FieldContent>
              <FieldLabel htmlFor="activo">Usuario activo</FieldLabel>
              <FieldDescription>
                Un usuario inactivo no puede iniciar sesión.
              </FieldDescription>
            </FieldContent>
            <Switch
              id="activo"
              checked={form.activo}
              onCheckedChange={(v) => set("activo", v)}
            />
          </Field>
        </FieldGroup>
      </div>

      <DrawerFooter className="flex-row justify-between border-t">
        <Button type="button" variant="outline" onClick={onCancelar}>
          Cancelar
        </Button>
        <Button type="submit" disabled={!valido}>
          <CheckIcon /> {esNuevo ? "Registrar usuario" : "Guardar cambios"}
        </Button>
      </DrawerFooter>
    </form>
  )
}

export function UsuarioDrawer({
  open,
  onOpenChange,
  usuario,
  onGuardar,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** null = registrar un usuario nuevo; con valor = editar */
  usuario: Usuario | null
  onGuardar: (usuario: Usuario) => void
}) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange} direction="right">
      <DrawerContent className="data-[vaul-drawer-direction=right]:w-full data-[vaul-drawer-direction=right]:sm:max-w-md">
        <DrawerHeader>
          <DrawerTitle>{usuario ? "Editar usuario" : "Nuevo usuario"}</DrawerTitle>
          <DrawerDescription>
            {usuario
              ? "Modifica los datos y el rol del usuario."
              : "Registra un usuario y asígnale un rol en la junta."}
          </DrawerDescription>
        </DrawerHeader>
        <Formulario
          usuario={usuario}
          onGuardar={(u) => {
            onGuardar(u)
            onOpenChange(false)
          }}
          onCancelar={() => onOpenChange(false)}
        />
      </DrawerContent>
    </Drawer>
  )
}
