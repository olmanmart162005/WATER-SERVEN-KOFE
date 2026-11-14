import * as React from "react"
import { avisarExito } from "@/lib/avisar"

import { FormDrawer } from "@/components/catalogo-drawers"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useCuentas } from "@/hooks/use-finanzas"
import { useAccionJunta } from "@/hooks/use-modulo"
import { api, jsonBody } from "@/lib/api"
import { almacenDemo, demoOpsFinanzas } from "@/lib/demo/fuentes"
import type { Categoria } from "@/lib/modulos/contratos"
import { avisarDemo } from "@/lib/modulos/fuente"
import { hoyLocal } from "@/lib/operaciones-api"

/** Registro de un saldo de corte: el saldo real de una cuenta en una fecha (extracto o arqueo). Uno por cuenta y fecha. */
export function SaldoDrawer({ open, onOpenChange, esDemo, cuentaInicial, fechaInicial }: {
  open: boolean
  onOpenChange: (open: boolean) => void
  esDemo: boolean
  cuentaInicial?: number
  fechaInicial?: string
}) {
  const ejecutar = useAccionJunta(almacenDemo)
  const [hoy] = React.useState(hoyLocal)
  const cuentas = useCuentas("activo")
  const [cuentaId, setCuentaId] = React.useState(cuentaInicial ? String(cuentaInicial) : "")
  const [fecha, setFecha] = React.useState(fechaInicial ?? hoy)
  const [saldo, setSaldo] = React.useState("")
  const saldoValido = /^-?\d{1,11}(\.\d{1,2})?$/.test(saldo.trim())
  return (
    <FormDrawer
      open={open}
      onOpenChange={onOpenChange}
      titulo="Registrar saldo de corte"
      descripcion="El saldo real de una cuenta en una fecha, según el extracto del banco o el arqueo de la caja."
      etiquetaGuardar="Registrar saldo"
      valido={cuentaId !== "" && fecha !== "" && fecha <= hoy && saldoValido}
      onSubmit={async () => {
        const [enteros, decimales = ""] = saldo.trim().split(".")
        const valor = `${enteros}.${decimales.padEnd(2, "0")}`
        await ejecutar({
          esDemo,
          real: (base) => api(`${base}/saldos-bancarios`, { method: "POST", body: jsonBody({ cuentaId: Number(cuentaId), fechaCorte: fecha, saldo: valor }) }),
          demo: (estado) => demoOpsFinanzas!.registrarSaldo(estado, { cuentaId: Number(cuentaId), fechaCorte: fecha, saldo: valor }),
        })
        if (esDemo) avisarDemo()
        else avisarExito("Saldo registrado")
      }}
    >
      <Field>
        <FieldLabel htmlFor="cuenta-saldo">Cuenta</FieldLabel>
        <Select value={cuentaId} onValueChange={setCuentaId}>
          <SelectTrigger id="cuenta-saldo"><SelectValue placeholder="Elegí una cuenta" /></SelectTrigger>
          <SelectContent>{cuentas.data?.map((c) => <SelectItem key={c.cuentaId} value={String(c.cuentaId)}>{c.alias ?? c.banco ?? "Caja"}</SelectItem>)}</SelectContent>
        </Select>
      </Field>
      <Field>
        <FieldLabel htmlFor="fecha-saldo">Fecha de corte</FieldLabel>
        <Input id="fecha-saldo" type="date" max={hoy} value={fecha} onChange={(e) => setFecha(e.target.value)} />
        <FieldDescription>No puede ser futura. Si ya hay un saldo para esa cuenta y fecha, se rechaza.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel htmlFor="monto-saldo">Saldo real</FieldLabel>
        <Input id="monto-saldo" inputMode="decimal" placeholder="0.00" value={saldo} onChange={(e) => setSaldo(e.target.value)} aria-invalid={saldo !== "" && !saldoValido} />
        <FieldDescription>Puede ser negativo (sobregiro).</FieldDescription>
      </Field>
    </FormDrawer>
  )
}

/** Alta o edición de una categoría financiera. El tipo solo se elige al crearla. Solo el superadmin puede escribir. */
export function CategoriaDrawer({ open, onOpenChange, categoria, esDemo }: {
  open: boolean
  onOpenChange: (open: boolean) => void
  categoria: Categoria | null
  esDemo: boolean
}) {
  const ejecutar = useAccionJunta(almacenDemo)
  const [nombre, setNombre] = React.useState(categoria?.nombre ?? "")
  const [tipo, setTipo] = React.useState<Categoria["tipo"]>(categoria?.tipo ?? "egreso")
  return (
    <FormDrawer
      open={open}
      onOpenChange={onOpenChange}
      titulo={categoria ? "Editar categoría" : "Nueva categoría"}
      descripcion="Las categorías son globales: aplican a todas las juntas."
      etiquetaGuardar={categoria ? "Guardar cambios" : "Crear categoría"}
      valido={nombre.trim() !== ""}
      onSubmit={async () => {
        await ejecutar({
          esDemo,
          real: (base) => api(`${base}/categorias-financieras${categoria ? `/${categoria.categoriaId}` : ""}`, {
            method: categoria ? "PATCH" : "POST", body: jsonBody(categoria ? { nombre: nombre.trim() } : { nombre: nombre.trim(), tipo }),
          }),
          demo: (estado) => (categoria
            ? demoOpsFinanzas!.editarCategoria(estado, categoria.categoriaId, nombre)
            : demoOpsFinanzas!.crearCategoria(estado, { nombre, tipo })),
        })
        if (esDemo) avisarDemo()
        else avisarExito(categoria ? "Categoría actualizada" : "Categoría creada")
      }}
    >
      <Field>
        <FieldLabel htmlFor="nombre-categoria">Nombre</FieldLabel>
        <Input id="nombre-categoria" maxLength={80} value={nombre} onChange={(e) => setNombre(e.target.value)} aria-required="true" />
      </Field>
      <Field>
        <FieldLabel htmlFor="tipo-categoria">Tipo</FieldLabel>
        <Select value={tipo} onValueChange={(v) => setTipo(v as Categoria["tipo"])} disabled={categoria !== null}>
          <SelectTrigger id="tipo-categoria"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="ingreso">Ingreso</SelectItem><SelectItem value="egreso">Egreso</SelectItem></SelectContent>
        </Select>
        {categoria && <FieldDescription>El tipo no se cambia después de crear la categoría.</FieldDescription>}
      </Field>
    </FormDrawer>
  )
}
