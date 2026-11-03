# Activación de CI y pendientes del sprint 1

## Estado comprobado en GitHub

Consulta del 3 de noviembre de 2026, sin modificar la configuración remota:

- Repositorio: `Joshi2006-dev/seminario-vinculacion`, privado; rama predeterminada `main`.
- Cuenta autenticada: `EwaME`, con permiso de publicación y sin permiso de administrador.
- `main` figura sin protección. No hay ejecuciones de GitHub Actions registradas al momento de la consulta.
- La API de rulesets responde 403: `Upgrade to GitHub Pro or make this repository public to enable this feature.`

La protección requiere que el propietario habilite un plan compatible para este repositorio privado y que un administrador aplique la regla. Esta configuración no se activó desde la sesión local. La visibilidad del repositorio no se modificó.

Husky ya está activo en la copia local; el workflow de GitHub Actions está versionado en la rama de trabajo. Los checks de CI pueden ejecutarse aunque todavía esté pendiente habilitar la protección de la rama.

## 1. Publicar el workflow y comprobar CI

Desde la raíz del repo, publicar la rama cuando corresponda:

```sh
git push origin feature/auth-rbac-users
```

Después:

1. Abrir la [pestaña Actions](https://github.com/Joshi2006-dev/seminario-vinculacion/actions) y comprobar la ejecución `CI`.
2. Esperar los checks `Backend`, `Frontend` y `E2E`. Si alguno falla, revisar su log y corregirlo antes de integrar.
3. Abrir el pull request contra `main` y comprobar también la ejecución sobre el resultado de la integración.
4. Si GitHub impide ejecutar Actions por una política del repositorio, el administrador debe revisar sus permisos de Actions y habilitar las acciones oficiales utilizadas por `.github/workflows/ci.yml`.

Las pruebas no necesitan secretos de Neon ni SMTP. Generan datos sintéticos y correo local. Los resultados de ejecución local están documentados; falta comprobar la ejecución real en los runners de GitHub.

## 2. Activar la protección de main

Cuando el propietario haya habilitado el plan necesario y CI tenga una ejecución exitosa:

1. Un administrador abre [Settings → Rules → Rulesets](https://github.com/Joshi2006-dev/seminario-vinculacion/settings/rules).
2. Selecciona **New ruleset → Import a ruleset**.
3. Importa [`.github/rulesets/main.json`](../.github/rulesets/main.json).
4. Revisa que el destino sea únicamente `main` y que el estado sea **Active**.
5. Confirma los checks `Backend`, `Frontend` y `E2E`, la exigencia de actualizar la rama antes del merge y la creación mediante pull request.
6. Guarda y comprueba en un PR que un check fallido impida el merge.

La regla también bloquea eliminación y force push de `main`, sin excepciones de bypass. Permite integrar un PR con los checks aprobados sin exigir un número mínimo de aprobaciones de revisión; el equipo puede acordar esa política por separado.

Guardar el JSON en el repositorio no lo activa automáticamente. El paso de importación requiere permisos y disponibilidad de la función en GitHub.

Documentación oficial: [importar rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/managing-rulesets-for-a-repository), [disponibilidad de protección de ramas](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) y [checks obligatorios](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks).

## 3. Pendientes para cerrar el bloque de seguridad del sprint

| Pendiente | Responsable o coordinación | Evidencia de cierre |
| --- | --- | --- |
| Aplicar la propuesta SQL y preparar semillas en development y QA | DBA | Cambio versionado confirmado; `security:check` indica disponibilidad completa |
| Actualizar introspección y probar la API con Neon | Backend, después de DBA | Esquema generado consistente, tipos y pruebas aprobados; flujos reales contra Neon |
| Ejecutar y aprobar CI remoto | Backend/equipo | Checks Backend, Frontend y E2E aprobados en el PR |
| Habilitar protección de main | Propietario/administrador | Plan compatible y ruleset activo, con comprobación de bloqueo de merge |
| Preparar y verificar el entorno QA del bloque | Equipo de despliegue + backend | URLs, conexiones y secretos de QA configurados; frontend consume la API correcta |
| Verificar recuperación por correo en QA | Backend + quien configure correo | Mensaje recibido mediante SMTP, enlace válido, expiración y uso único comprobados |
| Repetir casos de seguridad sobre Neon | Backend + QA | Aislamiento A/B, permisos, logout, cambio/reset y revocación comprobados; concurrencia de refresh con conexiones PostgreSQL independientes |
| Confirmar integración de bitácora y listado de juntas | Backend con Miguel y Astrid | Registro sensible y bitácora en la misma transacción; un único contrato/ruta para GET /juntas |
| Registrar revisión y aprobación de la entrega | Equipo + QA | PR revisado y evidencia de los casos requeridos por el sprint |

Para QA deben ajustarse `VITE_API_URL`, `CORS_ORIGINS` y `AUTH_FRONTEND_URL` a sus direcciones reales, junto con la configuración de cookies/HTTPS y SMTP. Los secretos se configuran fuera de Git.

La demo local ya cubre los flujos implementados; las pruebas locales no reemplazan estas comprobaciones de integración. Ver la [guía manual](../Backend/PRUEBAS_MANUALES_SPRINT1.md), el [contrato de seguridad](../Backend/SECURITY.md) y la [solicitud DBA](../Backend/database/proposals/SOLICITUD_DBA_SPRINT1.md).

## 4. Mejoras posteriores

Antes de operar con varias réplicas, compartir el almacén de rate limit entre procesos. Acordar con DBA la retención y limpieza de sesiones/tokens vencidos; los refresh consumidos se conservan hasta vencer su sesión para detectar reutilización.

Revisar los avisos moderados transitivos de dependencias y el tamaño del bundle con cambios compatibles. Estos puntos no agregan funcionalidades de otros sprints. El CRUD de juntas/catálogos y los módulos de abonados y pagos siguen fuera del bloque autorizado.
