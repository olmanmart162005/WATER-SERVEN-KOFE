import * as React from "react"

import { FormDrawer } from "@/components/catalogo-drawers"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card"
import { moneda } from "@/lib/catalogos"
import { METODOS_PAGO, type Cargo, type MetodoPago, type NuevoPago } from "@/lib/cuenta"

type ConexionOpcion = { id: string; codigo: string; abonado: string }

/** Selección por cargo: si se aplica y cuánto (texto, para poder editarlo) */
type Seleccion = Record<string, { marcado: boolean; monto: string }>

const aNumero = (texto: string) => Number.parseFloat(texto.replace(",", "."))

const pendientesDe = (cargos: Cargo[], conexionId: string) =>
  cargos
    .filter((c) => c.conexionId === conexionId && c.saldo > 0)
    .sort((a, b) => a.emision.localeCompare(b.emision))

/** Por defecto se aplica el saldo completo de cada cargo pendiente */
const seleccionInicial = (cargos: Cargo[], conexionId: string): Seleccion =>
  Object.fromEntries(
    pendientesDe(cargos, conexionId).map((c) => [c.id, { marcado: true, monto: String(c.saldo) }])
  )

export function PagoDrawer({
  open,
  onOpenChange,
  conexiones,
  conexionInicialId,
  cargos,
  aniosTalonario,
  onGuardar,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  conexiones: ConexionOpcion[]
  conexionInicialId: string
  cargos: Cargo[]
  aniosTalonario: number[]
  onGuardar: (pago: NuevoPago) => void
}) {
  const [conexionId, setConexionId] = React.useState(conexionInicialId)
  const [seleccion, setSeleccion] = React.useState<Seleccion>(() =>
    seleccionInicial(cargos, conexionInicialId)
  )
  const [fecha, setFecha] = React.useState(() => new Date().toISOString().slice(0, 10))
  const [metodo, setMetodo] = React.useState<MetodoPago>("Cooperativa")
  const [referencia, setReferencia] = React.useState("")
  const [anio, setAnio] = React.useState(String(aniosTalonario[0]))

  const pendientes = pendientesDe(cargos, conexionId)
  const saldoPendiente = pendientes.reduce((suma, c) => suma + c.saldo, 0)

  const cambiarConexion = (id: string) => {
    setConexionId(id)
    setSeleccion(seleccionInicial(cargos, id))
  }

  // Aplicaciones válidas: cargos marcados con un monto mayor que 0 y no mayor que su saldo
  const montoValido = (c: Cargo) => {
    const monto = aNumero(seleccion[c.id]?.monto ?? "")
    return Number.isFinite(monto) && monto > 0 && monto <= c.saldo
  }
  const marcados = pendientes.filter((c) => seleccion[c.id]?.marcado)
  const aplicaciones = marcados
    .filter(montoValido)
    .map((c) => ({ cargoId: c.id, monto: aNumero(seleccion[c.id].monto) }))
  const total = aplicaciones.reduce((suma, a) => suma + a.monto, 0)
  const parciales = marcados.filter(
    (c) => montoValido(c) && aNumero(seleccion[c.id].monto) < c.saldo
  )

  const valido =
    conexionId !== "" &&
    fecha !== "" &&
    marcados.length > 0 &&
    marcados.every(montoValido)

  return (
    <FormDrawer
      open={open}
      onOpenChange={onOpenChange}
      ancho="3xl"
      titulo="Registrar pago"
      descripcion="Elige los cargos que se pagan y cuánto se aplica a cada uno."
      etiquetaGuardar="Registrar pago"
      valido={valido}
      onSubmit={() =>
        onGuardar({
          conexionId,
          fecha,
          metodo,
          referencia: referencia.trim(),
          anio: Number(anio),
          aplicaciones,
        })
      }
    >
      <div className="grid gap-6 lg:grid-cols-[1fr_16rem]">
        <div className="flex flex-col gap-4">
          <Field>
            <FieldLabel htmlFor="pago-conexion">Conexión *</FieldLabel>
            <Select value={conexionId} onValueChange={cambiarConexion}>
              <SelectTrigger id="pago-conexion">
                <SelectValue placeholder="Selecciona una conexión" />
              </SelectTrigger>
              <SelectContent>
                {conexiones.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.codigo} · {c.abonado}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Saldo pendiente de la conexión</span>
            <span className="font-semibold tabular-nums">{moneda(saldoPendiente)}</span>
          </div>

          <p className="text-sm font-medium">Cargos pendientes</p>
          {pendientes.length === 0 ? (
            <p className="rounded-md border p-4 text-sm text-muted-foreground">
              Esta conexión no tiene cargos pendientes.
            </p>
          ) : (
            <div className="rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10" />
                    <TableHead>Concepto</TableHead>
                    <TableHead className="text-right">Saldo</TableHead>
                    <TableHead className="w-36">A aplicar</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pendientes.map((c) => {
                    const fila = seleccion[c.id]
                    return (
                      <TableRow key={c.id}>
                        <TableCell>
                          <Checkbox
                            aria-label={`Aplicar pago a ${c.concepto}`}
                            checked={fila?.marcado ?? false}
                            onCheckedChange={(v) =>
                              setSeleccion({
                                ...seleccion,
                                [c.id]: { ...fila, marcado: v === true },
                              })
                            }
                          />
                        </TableCell>
                        <TableCell>{c.concepto}</TableCell>
                        <TableCell className="text-right tabular-nums">
                          {moneda(c.saldo)}
                        </TableCell>
                        <TableCell>
                          <InputGroup>
                            <InputGroupAddon>
                              <InputGroupText>L</InputGroupText>
                            </InputGroupAddon>
                            <InputGroupInput
                              aria-label={`Monto a aplicar a ${c.concepto}`}
                              inputMode="decimal"
                              disabled={!fila?.marcado}
                              aria-invalid={fila?.marcado && !montoValido(c)}
                              value={fila?.monto ?? ""}
                              onChange={(e) =>
                                setSeleccion({
                                  ...seleccion,
                                  [c.id]: { ...fila, monto: e.target.value },
                                })
                              }
                            />
                          </InputGroup>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}

          {parciales.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <Badge variant="secondary">Pago parcial</Badge>
              {parciales
                .map(
                  (c) =>
                    `${c.concepto} queda con saldo de ${moneda(
                      c.saldo - aNumero(seleccion[c.id].monto)
                    )}`
                )
                .join(". ")}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <Field>
            <FieldLabel htmlFor="pago-fecha">Fecha del pago *</FieldLabel>
            <Input
              id="pago-fecha"
              type="date"
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="pago-metodo">Método *</FieldLabel>
            <Select value={metodo} onValueChange={(v) => setMetodo(v as MetodoPago)}>
              <SelectTrigger id="pago-metodo">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {METODOS_PAGO.map((m) => (
                  <SelectItem key={m} value={m}>
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field>
            <FieldLabel htmlFor="pago-referencia">Referencia</FieldLabel>
            <Input
              id="pago-referencia"
              value={referencia}
              onChange={(e) => setReferencia(e.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="pago-talonario">Talonario</FieldLabel>
            <Select value={anio} onValueChange={setAnio}>
              <SelectTrigger id="pago-talonario">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {aniosTalonario.map((a) => (
                  <SelectItem key={a} value={String(a)}>
                    {a}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldDescription>Año del talonario al que corresponde el pago.</FieldDescription>
          </Field>

          <Card>
            <CardContent className="flex flex-col gap-1">
              <CardDescription>
                Total a aplicar · {aplicaciones.length}{" "}
                {aplicaciones.length === 1 ? "cargo" : "cargos"}
              </CardDescription>
              <CardTitle className="text-3xl tabular-nums">{moneda(total)}</CardTitle>
            </CardContent>
          </Card>
        </div>
      </div>
    </FormDrawer>
  )
}
