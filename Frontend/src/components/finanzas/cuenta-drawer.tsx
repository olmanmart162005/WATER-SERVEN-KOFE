import * as React from "react"
import { avisarExito } from "@/lib/avisar"

import { FormDrawer } from "@/components/catalogo-drawers"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useAccionJunta } from "@/hooks/use-modulo"
import { api, jsonBody } from "@/lib/api"
import { almacenDemo, demoOpsFinanzas } from "@/lib/demo/fuentes"
import type { Cuenta } from "@/lib/modulos/contratos"
import { ETIQUETA_TIPO_CUENTA } from "@/lib/modulos/etiquetas"
import { avisarDemo } from "@/lib/modulos/fuente"
import { aDinero } from "@/lib/modulos/formato"

type Tipo = Cuenta["tipo"]

/** Alta o edición de una cuenta. Una cuenta que no es caja exige banco y número; el saldo inicial solo se fija al crearla. */
export function CuentaDrawer({ open, onOpenChange, cuenta, esDemo }: {
  open: boolean
  onOpenChange: (open: boolean) => void
  cuenta: Cuenta | null
  esDemo: boolean
}) {
  const ejecutar = useAccionJunta(almacenDemo)
  const [tipo, setTipo] = React.useState<Tipo>(cuenta?.tipo ?? "corriente")
  const [banco, setBanco] = React.useState(cuenta?.banco ?? "")
  const [numero, setNumero] = React.useState(cuenta?.numeroCuenta ?? "")
  const [alias, setAlias] = React.useState(cuenta?.alias ?? "")
  const [saldo, setSaldo] = React.useState(cuenta ? cuenta.saldoInicial : "0.00")
  const esCaja = tipo === "caja"
  const saldoValido = cuenta !== null || aDinero(saldo) !== null
  const valido = (esCaja || (banco.trim() !== "" && numero.trim() !== "")) && saldoValido
  return (
    <FormDrawer
      open={open}
      onOpenChange={onOpenChange}
      titulo={cuenta ? "Editar cuenta" : "Nueva cuenta"}
      descripcion="Cuentas de banco o cajas donde la junta recibe y guarda su dinero."
      etiquetaGuardar={cuenta ? "Guardar cambios" : "Crear cuenta"}
      valido={valido}
      onSubmit={async () => {
        const datos = { tipo, banco: esCaja ? "" : banco, numeroCuenta: esCaja ? "" : numero, alias }
        await ejecutar({
          esDemo,
          real: (base) => api(`${base}/cuentas-bancarias${cuenta ? `/${cuenta.cuentaId}` : ""}`, {
            method: cuenta ? "PATCH" : "POST",
            body: jsonBody(cuenta
              ? { banco: datos.banco || null, numeroCuenta: datos.numeroCuenta || null, alias: alias.trim() || null }
              : { tipo, banco: datos.banco || null, numeroCuenta: datos.numeroCuenta || null, alias: alias.trim() || null, saldoInicial: aDinero(saldo) }),
          }),
          demo: (estado) => (cuenta
            ? demoOpsFinanzas!.editarCuenta(estado, cuenta.cuentaId, datos)
            : demoOpsFinanzas!.crearCuenta(estado, { ...datos, saldoInicial: aDinero(saldo) ?? "0.00" })),
        })
        if (esDemo) avisarDemo()
        else avisarExito(cuenta ? "Cuenta actualizada" : "Cuenta creada")
      }}
    >
      <Field>
        <FieldLabel htmlFor="tipo-cuenta">Tipo de cuenta</FieldLabel>
        <Select value={tipo} onValueChange={(v) => setTipo(v as Tipo)} disabled={cuenta !== null}>
          <SelectTrigger id="tipo-cuenta"><SelectValue /></SelectTrigger>
          <SelectContent>{(Object.keys(ETIQUETA_TIPO_CUENTA) as Tipo[]).map((t) => <SelectItem key={t} value={t}>{ETIQUETA_TIPO_CUENTA[t]}</SelectItem>)}</SelectContent>
        </Select>
        {cuenta && <FieldDescription>El tipo no se cambia después de crear la cuenta.</FieldDescription>}
      </Field>
      <Field>
        <FieldLabel htmlFor="alias-cuenta">Nombre corto (opcional)</FieldLabel>
        <Input id="alias-cuenta" maxLength={60} value={alias} onChange={(e) => setAlias(e.target.value)} placeholder="Ej.: Cuenta principal" />
      </Field>
      {!esCaja && (
        <>
          <Field>
            <FieldLabel htmlFor="banco-cuenta">Banco</FieldLabel>
            <Input id="banco-cuenta" maxLength={80} value={banco} onChange={(e) => setBanco(e.target.value)} aria-required="true" />
          </Field>
          <Field>
            <FieldLabel htmlFor="numero-cuenta">Número de cuenta</FieldLabel>
            <Input id="numero-cuenta" maxLength={30} value={numero} onChange={(e) => setNumero(e.target.value)} aria-required="true" />
          </Field>
        </>
      )}
      {!cuenta && (
        <Field>
          <FieldLabel htmlFor="saldo-inicial">Saldo inicial</FieldLabel>
          <Input id="saldo-inicial" inputMode="decimal" value={saldo} onChange={(e) => setSaldo(e.target.value)} aria-invalid={!saldoValido} />
          <FieldDescription>Con cuánto dinero arranca la cuenta en el libro. No se puede cambiar después.</FieldDescription>
        </Field>
      )}
    </FormDrawer>
  )
}
