# Solicitud a DBA — seguridad y usuarios, sprint 1

Equipo, para avanzar con autenticación, autorización y administración de usuarios necesitamos estos cambios en la base. Les dejo la propuesta en `proposals/001_security.sql` para que la revisen y la incorporen a sus scripts versionados.

## 1. Roles y permisos por junta

Para este sprint proponemos mantener `roles`, `permisos` y `rol_permiso` como catálogos globales. Su modificación queda reservada al superadministrador. Los administradores de junta podrán asignar roles habilitados dentro de su propia junta, respetando los permisos que ellos tienen.

Para reforzarlo en la base, necesitamos `junta_roles_asignables(junta_id, rol_id)` y una FK compuesta desde `usuario_junta_rol`. Así una membresía no puede usar un rol que esa junta no tiene habilitado. El SQL conserva las combinaciones ya existentes; para nuevas juntas hace falta cargar la lista explícitamente. El backend comprobará además actor, junta activa, membresía activa y ausencia de elevación de privilegios.

No estamos agregando roles personalizados por junta en esta entrega. Si los requieren, habrá que revisar la propiedad de cada rol y sus referencias antes de habilitar su edición por administradores de junta.

La baja de una membresía debe ser local a la junta. Desactivar la cuenta global o cambiar sus datos identificatorios corresponde al propio usuario o al superadministrador; una junta no debe afectar las demás membresías.

## 2. Sesiones y contraseñas

Necesitamos:

| Cambio | Uso |
| --- | --- |
| `usuarios.debe_cambiar_password` | Obligar al cambio de contraseña temporal; existentes conservan `false`, nuevas cuentas usan `true`. |
| `usuarios.auth_version` + trigger | Invalidar sesiones si cambian contraseña, estado global, superadmin o requisito de cambio. |
| `auth_sesiones` | Sesión por dispositivo, usuario, expiración, último uso y revocación. |
| `auth_refresh_tokens` | Hashes de refresh tokens y fecha de consumo para rotación y detección de reutilización. |
| `auth_recuperaciones` | Hash del token de recuperación, versión de credenciales, expiración y uso único. |
| Índices únicos normalizados de usuario/correo | Evitar identidades duplicadas por mayúsculas o espacios. |

Las contraseñas se guardan como Argon2id; los tokens aleatorios se guardan como SHA-256. No se guardarán contraseñas ni tokens originales en bitácora. Las sesiones pertenecen al usuario global; la autorización por junta se consulta en cada operación.

## 3. Semillas y acceso para desarrollar/probar

- Dos juntas activas, con sectores y datos diferenciados.
- Un superadministrador y usuarios con permisos de administración, lectura y sin permisos; al menos una cuenta con membresías en ambas juntas.
- Una cuenta inactiva, una membresía inactiva y una junta inactiva para pruebas negativas.
- Permisos del contrato: `usuarios.ver`, `usuarios.crear`, `usuarios.editar`, `usuarios.asignar_roles`, `roles.ver`. Confirmar códigos si ya tienen otros para acordar un único catálogo.
- Definir `rol_permiso` y `junta_roles_asignables` explícitamente para esas semillas. Evitar conceder permisos a todos los roles de forma automática.
- Datos sintéticos y contraseñas temporales; no copiar credenciales reales. Backend puede generar el hash Argon2id para las semillas.
- Rol de conexión de aplicación con permisos de datos/secuencias necesarios y sin privilegios DDL ni administración del proyecto.

## 4. Aplicación y confirmación

1. Revisar duplicados normalizados de usuario/correo y resolverlos antes de aplicar los índices.
2. Revisar y aplicar la propuesta en `development`; confirmar después de sus comprobaciones.
3. Replicar en `qa` y cargar semillas separadas. Confirmar el identificador del cambio aplicado.
4. Compartir la lista de roles, permisos y asignaciones habilitadas, sin contraseñas en el repositorio.
5. Backend vuelve a ejecutar la introspección de Drizzle contra el esquema actualizado.

El agente no aplicó esta migración a Neon. Las pruebas de desarrollo se ejecutarán en PostgreSQL embebido aislado mientras ustedes la revisan. Coordinar con Miguel el registro transversal de bitácora; el módulo de seguridad utilizará la tabla actual y registrará sus cambios dentro de la misma transacción.

También necesitamos acordar retención de sesiones/tokens vencidos. Los refresh consumidos deben conservarse hasta vencer la sesión para poder detectar reutilización.

Durante las pruebas encontramos que la introspección inicial de Drizzle desordenaba algunas FK compuestas e índices. Ya corregimos los artefactos locales contrastándolos con `pg_constraint` y `pg_index`. Por favor mantengan como referencia sus scripts SQL originales y compartan cualquier cambio de restricciones; la exportación de columnas por sí sola no representa todos esos detalles.
