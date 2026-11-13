import { FlaskConicalIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"

/** Marca fija y visible en toda pantalla que muestra datos de demostración (solo desarrollo). */
export function DemoBadge() {
  return (
    <Badge variant="outline" className="gap-1.5 border-dashed" role="status">
      <FlaskConicalIcon aria-hidden="true" />
      Datos de demostración
    </Badge>
  )
}
