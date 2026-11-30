# Permiso ia.consultar para el asistente de IA
- Fecha y hora (ISO completo): 2026-11-30T14:00:00-06:00
- De (área / persona): Backend / módulo de inteligencia artificial
- Para (área): DBA
- Urgencia: alta
- Estado: rechazada
- Resolución: 2026-11-30 — ya no se necesita: el responsable decidió que el asistente sea para todos los usuarios de la junta, cada uno según sus permisos de datos (`abonados.ver`, `cobros.ver`), así que el código retiró `ia.consultar` del catálogo (35 códigos). No aplicar en otras ramas. En KOFE-Branch quedó aplicado antes del cambio: el código sobrante es inofensivo, porque el Backend ignora los códigos que no conoce (V56); el DBA puede quitarlo si quiere.

## Qué se necesita

Agregar un código al catálogo de permisos y dárselo a los administradores de las juntas que ya existen. No hay tablas, columnas ni vistas nuevas: el asistente solo **lee** `abonados`, `conexiones`, `pagos` y `vw_reporte_morosos`.

```sql
BEGIN;
INSERT INTO public.permisos (codigo, descripcion) VALUES
  ('ia.consultar', 'Usar el asistente de inteligencia artificial (consultas de solo lectura)')
ON CONFLICT (codigo) DO NOTHING;

-- Los admin_jN de juntas existentes reciben el permiso (sp_crear_roles_junta ya se lo da a las juntas nuevas,
-- porque asigna al admin todos los códigos del catálogo).
INSERT INTO public.roles_permisos (rol_id, permiso_id)
SELECT r.rol_id, p.permiso_id
FROM public.roles r
JOIN public.permisos p ON p.codigo = 'ia.consultar'
WHERE r.codigo = 'admin_j' || r.junta_id
ON CONFLICT DO NOTHING;
COMMIT;
```

## Para qué (qué desbloquea)

El módulo de IA (`Backend/src/modules/ia/`) exige `ia.consultar` en la junta, además del permiso del dato que consulta (`abonados.ver` para IA-01, `cobros.ver` para IA-02 e IA-03). El superadministrador queda excluido por código, aunque tenga todos los permisos.

## Impacto si se hace / riesgos

- El catálogo pasa de 35 a 36 códigos (`knownPermissions`).
- Los demás roles no reciben el permiso: cada administrador decide en «Roles y permisos» quién usa el asistente.
- Riesgo bajo: solo agrega una fila de catálogo y filas de asignación.

## Impacto si no se hace

Por V56, el Backend **no arranca** con este código si en la base falta `ia.consultar` («catálogo de permisos incompleto»). Aplicar este SQL en cada rama **antes** de desplegar el módulo.

## Criterios de aceptación

- `SELECT count(*) FROM permisos WHERE codigo='ia.consultar'` = 1 en development, qa y production.
- Cada `admin_jN` tiene el permiso.
- `npm run security:check` pasa.

## Referencias

`Backend/src/security/policy.ts`, `Backend/src/modules/ia/`, `docs/ia/`, V23, V39, V56.
