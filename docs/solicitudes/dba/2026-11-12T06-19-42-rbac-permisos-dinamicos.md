# RBAC con permisos asignables por rol (tablas `permisos` y `roles_permisos`)
- Fecha y hora (ISO completo): 2026-11-12T06:19:42-06:00
- De (área / persona): Backend / Edward
- Para (área): DBA
- Urgencia: alta
- Estado: pendiente

## Qué se necesita
Dos tablas nuevas y su carga inicial, para que el backend lea los permisos de cada rol desde la base en lugar del mapa fijo `rol → permisos` de `Backend/src/security/policy.ts`:

1. `permisos(permiso_id identity PK, codigo varchar(60) UNIQUE NOT NULL, descripcion varchar(200))`, con `codigo` en formato `modulo.accion` (CHECK `^[a-z]+\.[a-z_]+$`).
2. `roles_permisos(rol_id int NOT NULL, permiso_id int NOT NULL, PRIMARY KEY (rol_id, permiso_id))` con FK a `roles(rol_id)` y `permisos(permiso_id)`, `ON DELETE CASCADE` hacia `roles_permisos` únicamente.
3. Carga inicial de los 25 códigos vigentes (10 de administración + 15 operativos): usuarios.ver/crear/editar/asignar_roles, roles.ver, juntas.ver/editar, catalogos.ver/editar, bitacora.ver, abonados.ver/crear/editar, conexiones.ver/crear/editar/estado, cargos.ver/crear/anular, mensualidades.generar, pagos.ver/crear/anular/verificar.
4. Carga inicial de `roles_permisos` que **reproduzca el comportamiento actual**: `superadmin` y `admin_jN` con todos los permisos; los demás roles sin filas.
5. Trigger análogo a `fn_usuarios_roles_auth_version` para que un cambio en `roles_permisos` incremente `auth_version` de los usuarios con ese rol (invalida sesiones).

## Para qué (qué desbloquea)
El coordinador del proyecto pidió RBAC completo: crear roles nuevos y asignarles permisos por módulo desde una interfaz gráfica. Hoy cualquier rol distinto de `superadmin`/`admin_jN` tiene cero permisos y no existe dónde guardarlos.

## Impacto si se hace / riesgos
- Backend reescribe `memberships()` y `authorize()` para consultar estas tablas; queda `permissionsForRole` solo como respaldo/semilla de pruebas.
- **Requiere decisión del equipo** sobre reglas vigentes que hoy lo prohíben: `SPEC §C` ("permisos fijos backend, sin catálogo mutable"), `V5` (solo superadmin crea/edita roles), `V23` (privilegios solo de `superadmin`/`admin_jN`) y `RULES §6.3`. Backend propondrá el texto exacto de los cambios; no se editan sin confirmación (`RULES §1.2`).
- Riesgo de escalada: un admin de junta no debe poder otorgar permisos que él no tiene ni modificar el rol `superadmin`. Se validará en el backend y con pruebas negativas.
- Si se permiten roles personalizados por junta, hay que revisar la propiedad de cada rol (los roles ya son por junta: `roles.junta_id`).

## Impacto si no se hace
No se puede cumplir el requisito de RBAC con asignación de permisos por módulo; el Sprint 2 solo podrá operarse con cuentas de administrador de junta.

## Criterios de aceptación
- Las tablas existen en development y en la referencia `Backend/database/reference/`.
- `SELECT` de permisos de `admin_j1` devuelve los 25 códigos; el de `tesorero_j1` devuelve 0 filas.
- Cambiar una fila de `roles_permisos` incrementa `auth_version` de los usuarios afectados.
- El snapshot reconstruye PostgreSQL local (V10/V11).

## Referencias (archivos, V#, T#)
`Backend/src/security/policy.ts`, `Backend/src/security/repository.ts` (`memberships`, `authorize`), SPEC §C, V4, V5, V23, V26; `RULES §6.3`; plan `docs/analisis/backend/2026-11-12T05-55-51-plan-parte1-s1-cierre-e-infraestructura-s2.md`.
