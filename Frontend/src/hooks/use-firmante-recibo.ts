import { useMemo } from "react"

import { useAuth } from "@/components/auth-provider"
import { useRoles } from "@/components/roles-provider"
import type { UserRow } from "@/components/usuario-drawer"
import { useApiResource } from "@/hooks/use-api-resource"
import type { Firmante } from "@/lib/recibo"

/**
 * Quién firma o sella el recibo: el primer nombre y el primer apellido de quien registró el cobro y su rol en la junta
 * (por ejemplo «Administrador» o «Tesorero»), nunca su usuario.
 *
 * - Si el cobro lo registró la cuenta que está en sesión (el caso de Caja), sale de la propia sesión.
 * - Si lo registró otra persona, el recibo solo trae su id; sus datos se consultan únicamente si la cuenta puede ver usuarios
 *   (`usuarios.ver`) y los roles (`roles.ver`). Sin esos permisos no se inventa nada: el recibo sale sin nombre.
 * Cuando Backend publique `registradoPor` en el pago (solicitud `backend/2026-11-18T09-27-39-cobrador-en-recibos.md`),
 * esta resolución se reemplaza por ese dato.
 */
export function useFirmanteRecibo(usuarioId: number | undefined): Firmante | null {
  const auth = useAuth()
  const roles = useRoles()
  const sesion = auth.session
  const esPropio = usuarioId !== undefined && sesion?.user.id === usuarioId
  const puedeConsultar = usuarioId !== undefined && !esPropio && Boolean(auth.juntaId) && auth.can("usuarios.ver")
  const ajeno = useApiResource<UserRow>(puedeConsultar ? `/juntas/${auth.juntaId}/usuarios/${usuarioId}` : null, auth.identityKey).data

  return useMemo(() => {
    const unir = (nombres: string[]) => nombres.filter(Boolean).join(" · ") || null
    if (esPropio && sesion) {
      const { user } = sesion
      const membresia = sesion.juntas.find((j) => j.id === auth.juntaId)
      return { nombre: `${user.firstName} ${user.lastName}`.trim(), rol: user.superadmin ? "Superadministrador" : unir((membresia?.roles ?? []).map((r) => r.name)) }
    }
    if (ajeno) {
      const nombres = (ajeno.roleIds ?? []).map((id) => roles.roles.find((r) => r.id === id)?.name ?? "")
      return { nombre: `${ajeno.firstName} ${ajeno.lastName}`.trim(), rol: ajeno.superadmin ? "Superadministrador" : unir(nombres) }
    }
    return null
  }, [esPropio, sesion, auth.juntaId, ajeno, roles.roles])
}
