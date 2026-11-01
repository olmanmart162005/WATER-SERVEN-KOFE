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
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import {
  ACCIONES,
  MODULOS,
  ROL_VACIO,
  type Accion,
  type Modulo,
  type Rol,
} from "@/lib/roles"

type Form = Omit<Rol, "id">

const ETIQUETAS: Record<Accion, string> = {
  ver: "Ver",
  crear: "Crear",
  editar: "Editar",
  eliminar: "Eliminar",
}

function Formulario({
  rol,
  onGuardar,
  onCancelar,
}: {
  rol: Rol | null
  onGuardar: (rol: Rol) => void
  onCancelar: () => void
}) {
  const esNuevo = rol === null
  const [form, setForm] = React.useState<Form>(() => {
    const { id: _id, ...datos } = rol ?? { id: "", ...ROL_VACIO }
    return datos
  })

  const tiene = (m: Modulo, a: Accion) => form.permisos[m]?.includes(a) ?? false

  const alternar = (m: Modulo, a: Accion, activo: boolean) =>
    setForm((f) => {
      const actuales = f.permisos[m] ?? []
      const nuevas = activo
        ? ACCIONES.filter((x) => x === a || actuales.includes(x))
        : actuales.filter((x) => x !== a)
      return { ...f, permisos: { ...f.permisos, [m]: nuevas } }
    })

  const alternarModulo = (m: Modulo, activo: boolean) =>
    setForm((f) => ({
      ...f,
      permisos: { ...f.permisos, [m]: activo ? [...ACCIONES] : [] },
    }))

  const valido = form.nombre.trim() !== ""

  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(e) => {
        e.preventDefault()
        if (valido) onGuardar({ ...form, id: rol?.id ?? crypto.randomUUID() })
      }}
    >
      <div className="flex-1 overflow-y-auto px-4 pb-4">
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="nombre">Nombre del rol *</FieldLabel>
            <Input
              id="nombre"
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="descripcion">Descripción</FieldLabel>
            <Textarea
              id="descripcion"
              value={form.descripcion}
              onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
            />
          </Field>

          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Módulo</TableHead>
                  {ACCIONES.map((a) => (
                    <TableHead key={a} className="text-center">
                      {ETIQUETAS[a]}
                    </TableHead>
                  ))}
                  <TableHead className="text-center">Todo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {MODULOS.map((m) => (
                  <TableRow key={m}>
                    <TableCell className="font-medium">{m}</TableCell>
                    {ACCIONES.map((a) => (
                      <TableCell key={a} className="text-center">
                        <Checkbox
                          aria-label={`${ETIQUETAS[a]} en ${m}`}
                          checked={tiene(m, a)}
                          onCheckedChange={(v) => alternar(m, a, v === true)}
                        />
                      </TableCell>
                    ))}
                    <TableCell className="text-center">
                      <Checkbox
                        aria-label={`Todos los permisos de ${m}`}
                        checked={(form.permisos[m]?.length ?? 0) === ACCIONES.length}
                        onCheckedChange={(v) => alternarModulo(m, v === true)}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </FieldGroup>
      </div>

      <DrawerFooter className="flex-row justify-between border-t">
        <Button type="button" variant="outline" onClick={onCancelar}>
          Cancelar
        </Button>
        <Button type="submit" disabled={!valido}>
          <CheckIcon /> {esNuevo ? "Crear rol" : "Guardar cambios"}
        </Button>
      </DrawerFooter>
    </form>
  )
}

export function RolDrawer({
  open,
  onOpenChange,
  rol,
  onGuardar,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** null = crear un rol nuevo; con valor = editar */
  rol: Rol | null
  onGuardar: (rol: Rol) => void
}) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange} direction="right">
      <DrawerContent className="data-[vaul-drawer-direction=right]:w-full data-[vaul-drawer-direction=right]:sm:max-w-2xl">
        <DrawerHeader>
          <DrawerTitle>{rol ? "Editar rol" : "Nuevo rol"}</DrawerTitle>
          <DrawerDescription>
            {rol
              ? "Modifica el nombre y los permisos del rol."
              : "Define el rol y los permisos que tendrá en cada módulo."}
          </DrawerDescription>
        </DrawerHeader>
        <Formulario
          rol={rol}
          onGuardar={(r) => {
            onGuardar(r)
            onOpenChange(false)
          }}
          onCancelar={() => onOpenChange(false)}
        />
      </DrawerContent>
    </Drawer>
  )
}
