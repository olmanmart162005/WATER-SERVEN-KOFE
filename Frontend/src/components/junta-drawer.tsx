import * as React from "react"
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  InfoIcon,
  PlusIcon,
  XIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { PasswordInput } from "@/components/password-input"
import { isPasswordLengthValid, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/lib/password-policy"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Stepper,
  StepperContent,
  StepperIndicator,
  StepperItem,
  StepperNav,
  StepperPanel,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from "@/components/reui/stepper"
import {
  CATEGORIAS_FINANCIERAS,
  JUNTA_VACIA,
  MONEDAS,
  type Junta,
} from "@/lib/juntas"

const PASOS = [
  "Datos de la junta",
  "Parámetros",
  "Tarifas y catálogos",
  "Administrador",
]

const TOTAL_CATEGORIAS =
  CATEGORIAS_FINANCIERAS.ingresos.length + CATEGORIAS_FINANCIERAS.gastos.length

type Form = Omit<Junta, "id">

function pasoValido(paso: number, f: Form, esNueva: boolean) {
  const lleno = (...valores: string[]) => valores.every((v) => v.trim() !== "")
  switch (paso) {
    case 1:
      return lleno(f.nombre, f.departamento, f.municipio)
    case 2:
      return lleno(
        f.mesesMora,
        f.diaVencimiento,
        f.moneda,
        f.costoReconexion,
        f.costoPegue,
        f.multaInasistencia,
        f.reposicionTalonario
      )
    case 3:
      return (
        f.tarifas.length > 0 &&
        f.tarifas.every((t) => lleno(t.nombre, t.monto)) &&
        f.sectores.length > 0 &&
        f.sectores.every((s) => lleno(s))
      )
    case 4:
      return (
        lleno(f.adminNombre, f.adminCorreo, f.adminUsuario) &&
        (esNueva ? isPasswordLengthValid(f.adminPassword) : f.adminPassword === "" || isPasswordLengthValid(f.adminPassword))
      )
    default:
      return false
  }
}

function CampoMonto({
  id,
  label,
  value,
  simbolo,
  onChange,
}: {
  id: string
  label: string
  value: string
  simbolo: string
  onChange: (value: string) => void
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label} *</FieldLabel>
      <InputGroup>
        <InputGroupAddon>
          <InputGroupText>{simbolo}</InputGroupText>
        </InputGroupAddon>
        <InputGroupInput
          id={id}
          inputMode="decimal"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </InputGroup>
    </Field>
  )
}

function Asistente({
  junta,
  onGuardar,
  onCancelar,
}: {
  junta: Junta | null
  onGuardar: (junta: Junta) => void
  onCancelar: () => void
}) {
  const esNueva = junta === null
  const [paso, setPaso] = React.useState(1)
  const [form, setForm] = React.useState<Form>(() => {
    const { id: _id, ...datos } = junta ?? { id: "", ...JUNTA_VACIA }
    return datos
  })

  const set = <K extends keyof Form>(campo: K, valor: Form[K]) =>
    setForm((f) => ({ ...f, [campo]: valor }))

  const simbolo = form.moneda === "USD" ? "$" : "L"
  const valido = pasoValido(paso, form, esNueva)
  const puedeIr = (destino: number) =>
    Array.from({ length: destino - 1 }, (_, i) => i + 1).every((p) =>
      pasoValido(p, form, esNueva)
    )

  const guardar = () =>
    onGuardar({ ...form, id: junta?.id ?? crypto.randomUUID() })

  return (
    <>
      <div className="flex-1 overflow-y-auto px-4 pb-4">
        <Stepper
          value={paso}
          onValueChange={(destino) => puedeIr(destino) && setPaso(destino)}
          className="flex flex-col gap-6"
        >
          <StepperNav>
            {PASOS.map((titulo, i) => (
              <StepperItem key={titulo} step={i + 1} className="gap-2">
                <StepperTrigger className="flex items-center gap-2">
                  <StepperIndicator>{i + 1}</StepperIndicator>
                  <StepperTitle className="hidden sm:block">{titulo}</StepperTitle>
                </StepperTrigger>
                {i < PASOS.length - 1 && <StepperSeparator />}
              </StepperItem>
            ))}
          </StepperNav>

          <StepperPanel>
            <StepperContent value={1} className="motion-step-in">
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="nombre">Nombre de la junta *</FieldLabel>
                  <Input
                    id="nombre"
                    placeholder="J.A.A.P.S. Colonia Gracias a Cristo"
                    value={form.nombre}
                    onChange={(e) => set("nombre", e.target.value)}
                  />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="departamento">Departamento *</FieldLabel>
                    <Input
                      id="departamento"
                      placeholder="Choluteca"
                      value={form.departamento}
                      onChange={(e) => set("departamento", e.target.value)}
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="municipio">Municipio *</FieldLabel>
                    <Input
                      id="municipio"
                      placeholder="Choluteca"
                      value={form.municipio}
                      onChange={(e) => set("municipio", e.target.value)}
                    />
                  </Field>
                </div>
                <Field>
                  <FieldLabel htmlFor="estado">Estado</FieldLabel>
                  <Select
                    value={form.estado}
                    onValueChange={(v) => set("estado", v as Form["estado"])}
                  >
                    <SelectTrigger id="estado">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="activa">Activa</SelectItem>
                      <SelectItem value="inactiva">Inactiva</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </FieldGroup>
            </StepperContent>

            <StepperContent value={2} className="motion-step-in">
              <FieldGroup>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-medium">Parámetros de cobro y servicio</h3>
                  <Badge variant="secondary">Valores sugeridos, editables</Badge>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="mesesMora">
                      Meses de mora para suspender *
                    </FieldLabel>
                    <Input
                      id="mesesMora"
                      inputMode="numeric"
                      value={form.mesesMora}
                      onChange={(e) => set("mesesMora", e.target.value)}
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="diaVencimiento">
                      Día de vencimiento mensual *
                    </FieldLabel>
                    <Input
                      id="diaVencimiento"
                      inputMode="numeric"
                      value={form.diaVencimiento}
                      onChange={(e) => set("diaVencimiento", e.target.value)}
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="moneda">Moneda *</FieldLabel>
                    <Select
                      value={form.moneda}
                      onValueChange={(v) => set("moneda", v)}
                    >
                      <SelectTrigger id="moneda">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {MONEDAS.map((m) => (
                          <SelectItem key={m.value} value={m.value}>
                            {m.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <CampoMonto
                    id="costoReconexion"
                    label="Costo de reconexión"
                    simbolo={simbolo}
                    value={form.costoReconexion}
                    onChange={(v) => set("costoReconexion", v)}
                  />
                  <CampoMonto
                    id="costoPegue"
                    label="Costo de pegue"
                    simbolo={simbolo}
                    value={form.costoPegue}
                    onChange={(v) => set("costoPegue", v)}
                  />
                  <CampoMonto
                    id="multaInasistencia"
                    label="Multa por inasistencia"
                    simbolo={simbolo}
                    value={form.multaInasistencia}
                    onChange={(v) => set("multaInasistencia", v)}
                  />
                  <CampoMonto
                    id="reposicionTalonario"
                    label="Reposición de talonario"
                    simbolo={simbolo}
                    value={form.reposicionTalonario}
                    onChange={(v) => set("reposicionTalonario", v)}
                  />
                </div>
                <FieldDescription className="flex items-center gap-2 rounded-md bg-muted p-3">
                  <InfoIcon className="size-4 shrink-0" />
                  Estos valores se aplican a los cargos nuevos de la junta
                </FieldDescription>
              </FieldGroup>
            </StepperContent>

            <StepperContent value={3} className="motion-step-in">
              <div className="grid gap-4 lg:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle>Tipos de tarifa</CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-2">
                    {form.tarifas.map((t, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <Input
                          aria-label="Nombre de la tarifa"
                          placeholder="General"
                          value={t.nombre}
                          onChange={(e) =>
                            set(
                              "tarifas",
                              form.tarifas.map((x, j) =>
                                j === i ? { ...x, nombre: e.target.value } : x
                              )
                            )
                          }
                        />
                        <InputGroup className="w-32 shrink-0">
                          <InputGroupAddon>
                            <InputGroupText>{simbolo}</InputGroupText>
                          </InputGroupAddon>
                          <InputGroupInput
                            aria-label="Monto mensual"
                            inputMode="decimal"
                            value={t.monto}
                            onChange={(e) =>
                              set(
                                "tarifas",
                                form.tarifas.map((x, j) =>
                                  j === i ? { ...x, monto: e.target.value } : x
                                )
                              )
                            }
                          />
                        </InputGroup>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label="Quitar tarifa"
                          onClick={() =>
                            set(
                              "tarifas",
                              form.tarifas.filter((_, j) => j !== i)
                            )
                          }
                        >
                          <XIcon />
                        </Button>
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      className="border-dashed"
                      onClick={() =>
                        set("tarifas", [...form.tarifas, { nombre: "", monto: "" }])
                      }
                    >
                      <PlusIcon /> Agregar tipo
                    </Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Sectores</CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-2">
                    {form.sectores.map((s, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <Input
                          aria-label={`Sector ${i + 1}`}
                          value={s}
                          onChange={(e) =>
                            set(
                              "sectores",
                              form.sectores.map((x, j) =>
                                j === i ? e.target.value : x
                              )
                            )
                          }
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label="Quitar sector"
                          onClick={() =>
                            set(
                              "sectores",
                              form.sectores.filter((_, j) => j !== i)
                            )
                          }
                        >
                          <XIcon />
                        </Button>
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      className="border-dashed"
                      onClick={() =>
                        set("sectores", [
                          ...form.sectores,
                          `Sector ${form.sectores.length + 1}`,
                        ])
                      }
                    >
                      <PlusIcon /> Agregar sector
                    </Button>
                  </CardContent>
                </Card>

                <Card className="lg:col-span-2">
                  <CardHeader className="flex-row items-center justify-between">
                    <CardTitle>Categorías financieras</CardTitle>
                    <Badge variant="secondary">{TOTAL_CATEGORIAS} sugeridas</Badge>
                  </CardHeader>
                  <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
                    <div>
                      <p className="mb-2 font-medium text-primary">Ingresos</p>
                      <ul className="flex flex-col gap-1.5">
                        {CATEGORIAS_FINANCIERAS.ingresos.map((c) => (
                          <li key={c}>{c}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="mb-2 font-medium text-destructive">Gastos</p>
                      <ul className="flex flex-col gap-1.5">
                        {CATEGORIAS_FINANCIERAS.gastos.map((c) => (
                          <li key={c}>{c}</li>
                        ))}
                      </ul>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </StepperContent>

            <StepperContent value={4} className="motion-step-in">
              <div className="grid gap-4 lg:grid-cols-[1fr_16rem]">
                <FieldGroup>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-medium">Administrador de la junta</h3>
                    <Badge variant="secondary">Rol: Administrador de junta</Badge>
                  </div>
                  <Field>
                    <FieldLabel htmlFor="adminNombre">Nombre completo *</FieldLabel>
                    <Input
                      id="adminNombre"
                      value={form.adminNombre}
                      onChange={(e) => set("adminNombre", e.target.value)}
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="adminCorreo">Correo *</FieldLabel>
                    <Input
                      id="adminCorreo"
                      type="email"
                      value={form.adminCorreo}
                      onChange={(e) => set("adminCorreo", e.target.value)}
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="adminUsuario">Nombre de usuario *</FieldLabel>
                    <Input
                      id="adminUsuario"
                      value={form.adminUsuario}
                      onChange={(e) => set("adminUsuario", e.target.value)}
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="adminPassword">
                      Contraseña temporal {esNueva && "*"}
                    </FieldLabel>
                    <PasswordInput
                      id="adminPassword"
                      showStrength
                      autoComplete="new-password"
                      minLength={PASSWORD_MIN_LENGTH}
                      maxLength={PASSWORD_MAX_LENGTH}
                      placeholder={esNueva ? undefined : "Dejar vacío para no cambiarla"}
                      value={form.adminPassword}
                      onChange={(e) => set("adminPassword", e.target.value)}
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
                </FieldGroup>

                <Card className="h-fit bg-muted/50">
                  <CardHeader>
                    <CardTitle>Resumen</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <dl className="flex flex-col gap-2 text-sm">
                      {[
                        ["Junta", form.nombre || "—"],
                        ["Ubicación", form.municipio || "—"],
                        ["Moneda", form.moneda],
                        ["Tarifas", form.tarifas.length],
                        ["Sectores", form.sectores.length],
                        ["Categorías", TOTAL_CATEGORIAS],
                      ].map(([k, v]) => (
                        <div key={k} className="flex justify-between gap-2">
                          <dt className="flex items-center gap-1.5 text-muted-foreground">
                            <CheckIcon className="size-3.5" />
                            {k}
                          </dt>
                          <dd className="text-right font-medium">{v}</dd>
                        </div>
                      ))}
                    </dl>
                  </CardContent>
                </Card>
              </div>
            </StepperContent>
          </StepperPanel>
        </Stepper>
      </div>

      <DrawerFooter className="flex-row justify-between border-t">
        {paso === 1 ? (
          <Button type="button" variant="outline" onClick={onCancelar}>
            Cancelar
          </Button>
        ) : (
          <Button type="button" variant="outline" onClick={() => setPaso(paso - 1)}>
            <ArrowLeftIcon /> Atrás
          </Button>
        )}
        {paso < PASOS.length ? (
          <Button type="button" disabled={!valido} onClick={() => setPaso(paso + 1)}>
            Siguiente <ArrowRightIcon />
          </Button>
        ) : (
          <Button type="button" disabled={!valido} onClick={guardar}>
            <CheckIcon /> {esNueva ? "Crear junta" : "Guardar cambios"}
          </Button>
        )}
      </DrawerFooter>
    </>
  )
}

export function JuntaDrawer({
  open,
  onOpenChange,
  junta,
  onGuardar,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** null = crear una junta nueva; con valor = editar */
  junta: Junta | null
  onGuardar: (junta: Junta) => void
}) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange} direction="right">
      <DrawerContent className="data-[vaul-drawer-direction=right]:w-full data-[vaul-drawer-direction=right]:sm:max-w-3xl">
        <DrawerHeader>
          <DrawerTitle>{junta ? "Editar junta" : "Nueva junta"}</DrawerTitle>
          <DrawerDescription>
            {junta
              ? "Modifica los datos y parámetros de la junta."
              : "Completa los pasos para crear la junta."}
          </DrawerDescription>
        </DrawerHeader>
        <Asistente
          junta={junta}
          onGuardar={(j) => {
            onGuardar(j)
            onOpenChange(false)
          }}
          onCancelar={() => onOpenChange(false)}
        />
      </DrawerContent>
    </Drawer>
  )
}
