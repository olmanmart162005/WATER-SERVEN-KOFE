import { cn } from "cn"
import { Link } from "react-router"

import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export function ChangePasswordForm({
  className,
  ...props
}: React.ComponentProps<"form">) {
  return (
    <form className={cn("flex flex-col gap-6", className)} {...props}>
      <FieldGroup>
        <div className="flex flex-col items-center gap-1 text-center">
          <h1 className="text-2xl font-bold">Cambiar contraseña</h1>
          <p className="text-sm text-balance text-muted-foreground">
            Ingresa tu nueva contraseña
          </p>
        </div>
        <Field>
          <FieldLabel htmlFor="password">Nueva contraseña</FieldLabel>
          <Input
            id="password"
            type="password"
            required
            minLength={8}
            className="bg-background"
          />
          <FieldDescription>Debe tener al menos 8 caracteres.</FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor="confirm-password">Confirmar contraseña</FieldLabel>
          <Input
            id="confirm-password"
            type="password"
            required
            minLength={8}
            className="bg-background"
          />
        </Field>
        <Field>
          <Button type="submit">Cambiar contraseña</Button>
          <FieldDescription className="text-center">
            <Link to="/login" className="underline underline-offset-4">
              Volver a iniciar sesión
            </Link>
          </FieldDescription>
        </Field>
      </FieldGroup>
    </form>
  )
}
