# Cómo probar los cambios del sprint 1

## 1. Qué entorno usar

| Dirección | Qué podés probar |
| --- | --- |
| http://localhost:5174/login | Frontend conectado: autenticación, perfil, usuarios, roles y permisos. |
| http://localhost:3001/docs/ | API funcional de seguridad desde Swagger. |
| http://localhost:3001/health | Estado del servidor; devuelve `{"status":"ok"}`. |

El bloque de seguridad del frontend ya utiliza la API real de la demo. Podés probarlo desde las pantallas o desde Swagger.
La selección de junta es de solo lectura; los demás módulos conservan su estado previo y quedan fuera de esta integración.
La API demo utiliza PostgreSQL embebido con datos sintéticos locales; estas pruebas no modifican Neon.

La configuración local del frontend debe contener `VITE_API_URL=http://localhost:3001` en `Frontend/.env.local` (ignorado por Git).
Si clonás el repo, copiá `Frontend/.env.example` a ese archivo.

Si los servicios se apagan, ejecutá estos comandos desde la raíz del repo, cada uno en una terminal distinta:

```powershell
npm --prefix Backend run dev:security-demo
```

```powershell
npm --prefix Frontend run dev -- --host localhost --port 5174 --strictPort
```

## 2. Usuarios de prueba

Abrí `Backend/.local/security-demo/credentials.json` y copiá únicamente el valor de `password`.
Esa es la contraseña inicial compartida de estas cuentas de demostración; `jwtSecret` no se introduce en Swagger.

| Usuario | Acceso inicial |
| --- | --- |
| `demo.root` | Superadministrador; administra catálogos globales y todas las juntas. |
| `demo.admin_a` | Administra usuarios y asignaciones de la Junta A (ID 1). |
| `demo.admin_b` | Administra usuarios y asignaciones de la Junta B (ID 2). |
| `demo.lector` | Consulta usuarios y roles en ambas juntas; no puede crear ni asignar roles. |

Estos IDs corresponden a las semillas iniciales de la demo. Confirmá los valores con los listados de la API si después agregás más datos.
Para probar cambios y recuperación de contraseña, creá una cuenta nueva como se indica más abajo y conservá las cuentas iniciales.
La demo persiste los cambios al reiniciar; repetir un código, usuario o correo ya creado puede devolver 409.

## 3. Recorrido desde el frontend conectado

1. Abrí http://localhost:5174/login e ingresá con `demo.admin_a` y la contraseña del archivo local.
2. En **Mis juntas**, entrá a **Demo Junta A**. El listado de usuarios proviene de la API; recargar conserva la sesión mediante cookie HttpOnly.
3. En **Nuevo usuario**, completá nombre, correo y usuario únicos, seleccioná **Lector demo** y una contraseña temporal de al menos 12 caracteres. Esperá la confirmación de la API.
4. Cerrá sesión desde el menú de tu usuario. Ingresá con la cuenta nueva: debe exigir cambio de contraseña antes de permitir acceder al sistema.
5. Probá el ojito, la barra de fuerza y la confirmación. Al guardar se revocan las sesiones anteriores; volvé a ingresar con la nueva contraseña.
6. Como `demo.lector`, cambiá entre A y B desde el selector de junta. Los registros deben cambiar y no debe aparecer **Nuevo usuario** ni la edición de roles globales.
7. En **Mi perfil**, cambiá tu nombre y recargá para comprobar persistencia. El correo y el usuario se editan en la administración global, por superadmin.
8. Como `demo.root`, entrá a **Roles y permisos**: creá un rol, asignale permisos y habilitalo en **Roles de esta junta**. Después podés asignarlo a usuarios de esa junta.
9. En **Usuarios**, root puede abrir **Cuentas globales**, editar los datos o desactivar una cuenta. **Desactivar acceso** en miembros afecta únicamente la junta elegida.
10. Para recuperar tu cuenta nueva, usá **¿Olvidaste tu contraseña?**. Abrí el JSON correspondiente en `Backend/.local/security-demo/mail/` y pegá su propiedad `url` completa en el navegador. Guardá una nueva contraseña e ingresá otra vez.
11. Abrí una segunda pestaña: debe restaurar la sesión. Al cerrar sesión en una, ambas deben volver al login.

Los errores de red o validación deben mostrarse sin cerrar el formulario ni borrar sus campos. El botón de guardar no confirma éxito hasta recibir respuesta del servidor.
`/registro` redirige al login: las cuentas se crean por administradores, sin registro público.
Para comprobar un cambio de contraseña incorrecto, hacelo en **Mi perfil**: debe mostrar el error y permitir corregirlo conservando la sesión.

## 4. Primer login y uso de Swagger

1. Abrí http://localhost:3001/docs/.
2. Buscá `POST /auth/login` dentro de **Autenticación**.
3. Presioná **Try it out** y reemplazá el cuerpo por:

```json
{
  "login": "demo.admin_a",
  "password": "PEGAR_ACA_EL_VALOR_DE_PASSWORD"
}
```

4. Presioná **Execute**. Esperado: HTTP **200**, `accessToken`, `user` y `juntas` con la Junta A.
5. Copiá el valor de `accessToken`, sin las comillas.
6. Presioná **Authorize**, arriba de Swagger; pegá el JWT en `bearerAuth` y confirmá. No agregués `Bearer`: Swagger lo añade.
7. Ejecutá `GET /auth/me`. Esperado: HTTP **200**, datos de `demo.admin_a`, roles y permisos de la Junta A.

Cada vez que cambies de usuario o recibas un JWT nuevo después de refresh, reemplazá el valor en **Authorize**.
El login también establece una cookie HttpOnly de refresh, que el navegador maneja automáticamente.
Probá un usuario a la vez: otro login en el mismo navegador reemplaza esa cookie.
El botón de salir del diálogo **Authorize** solo retira el JWT de Swagger; para probar logout usá el endpoint de la API.

## 5. Casos manuales de seguridad

### A. Credenciales incorrectas y acceso anónimo

- En `POST /auth/login`, probá una contraseña incorrecta y después un usuario inexistente.
- Ambos deben devolver **401** con el mismo mensaje: `Credenciales inválidas`.
- Retirá temporalmente la autorización de Swagger y ejecutá `GET /auth/me`: debe devolver **401**.
- Volvé a iniciar sesión como `demo.admin_a` y autorizá su JWT para continuar.

### B. Acceso a la junta propia y aislamiento

Con `demo.admin_a`:

| Petición | Resultado esperado |
| --- | --- |
| `GET /juntas` | 200; solo Junta A. |
| `GET /juntas/1/usuarios` | 200; miembros de A. |
| `GET /juntas/2/usuarios` | 403; acceso rechazado. |
| `GET /juntas/1/roles` | 200; roles habilitados de A. |

Podés repetir con `demo.admin_b`: consulta B y no puede consultar A.
Cambiar el `juntaId` en la URL no debe dar acceso a otra organización.

### C. Usuario de solo lectura

Iniciá sesión como `demo.lector`, reemplazá el JWT en **Authorize** y verificá:

- `GET /juntas/1/usuarios` y `GET /juntas/2/usuarios`: **200**.
- `POST /juntas/1/usuarios`, con un cuerpo válido como el del caso siguiente: **403**.
- `PUT /roles/1/permisos`, con `{"permissionIds":[1]}`: **403**.

### D. Crear una cuenta y exigir cambio de contraseña

1. Iniciá sesión como `demo.admin_a` y autorizá su JWT.
2. En `GET /juntas/1/roles`, confirmá el ID del rol lector (inicialmente **2**).
3. Ejecutá `POST /juntas/1/usuarios`, usando `juntaId=1`:

```json
{
  "username": "prueba.sprint1.01",
  "email": "prueba.sprint1.01@example.test",
  "name": "Prueba Sprint 1",
  "password": "Temporal.Prueba.2026!",
  "roleIds": [2]
}
```

Esperado: **201**, un `id` nuevo y `mustChangePassword=true`. Guardá ese ID para los casos siguientes.
Si repetís la prueba, cambiá el sufijo tanto del usuario como del correo.

4. Iniciá sesión con esa cuenta y su contraseña temporal; autorizá su JWT.
5. `GET /auth/me`: **200**, con `mustChangePassword=true`.
6. `GET /juntas/1/usuarios`: **403**, porque primero debe cambiar contraseña.
7. Ejecutá `POST /auth/change-password`:

```json
{
  "currentPassword": "Temporal.Prueba.2026!",
  "newPassword": "Nueva.Prueba.2026!"
}
```

Esperado: **200**. `GET /auth/me` con el JWT anterior devuelve **401** porque se revocaron las sesiones.
8. Iniciá sesión con `Nueva.Prueba.2026!`, autorizá el JWT nuevo y consultá `/auth/me`: el flag debe ser `false`.
9. `GET /juntas/1/usuarios` ahora debe devolver **200**, por el permiso de lectura asignado.

### E. Validación de datos y elevación de privilegios

Con `demo.admin_a`, repetí el cuerpo válido de creación cambiando una cosa a la vez:

| Cambio | Resultado esperado |
| --- | --- |
| Contraseña de menos de 12 caracteres | 400. |
| Agregar `"superadmin": true` | 400; el cuerpo no admite ese campo. |
| `roleIds: [2, 2]` | 400; roles repetidos. |
| Repetir exactamente usuario/correo ya creados | 409. |

El administrador de junta tampoco puede modificar roles globales: `PUT /roles/1/permisos` devuelve **403**.
Para probar que no puede cambiar su propia membresía, obtené su ID en `/auth/me` y ejecutá
`PUT /juntas/1/usuarios/<SU_ID>/roles` con `{"roleIds":[2]}`: **403**.

### F. Baja de una membresía sin desactivar la cuenta global

1. Con el JWT de `demo.admin_a`, consultá `GET /juntas/1/usuarios` y ubicá a `demo.lector` (ID inicial **3**).
2. Ejecutá `PATCH /juntas/1/usuarios/3/membresia` con:

```json
{ "active": false }
```

Esperado: **200**.
3. Iniciá sesión como `demo.lector` y autorizá su JWT.
4. `GET /juntas/1/usuarios`: **403**; `GET /juntas/2/usuarios`: **200**.
5. Para restaurar la demo, volvé a iniciar sesión como `demo.admin_a` y repetí el PATCH con `{"active":true}`.

### G. Refresh y logout efectivo

1. Hacé un login nuevo como `demo.admin_a` y autorizá el JWT de esa respuesta.
2. Ejecutá `POST /auth/refresh` sin cuerpo. El navegador envía la cookie automáticamente.
3. Esperado: **200**, nuevo `accessToken` y cookie renovada. Reemplazá el JWT en **Authorize**.
4. Ejecutá `POST /auth/logout`: **200**.
5. Sin retirar el JWT de Swagger, ejecutá `GET /auth/me`: **401**. Así se comprueba que el servidor lo invalidó.
6. `POST /auth/refresh` también debe devolver **401** después del logout.

Refresh y logout necesitan un `Origin` permitido. La demo admite el origen de Swagger en localhost:3001.
Si recibís 403 con `Origen no autorizado`, revisá la URL desde la que abriste Swagger y el encabezado Origin de la petición.
La rotación con reutilización deliberada de una cookie anterior se verifica automáticamente en la suite; no necesitás extraer cookies HttpOnly para esta guía.

### H. Recuperación de contraseña

Usá la cuenta nueva creada en el caso D:

1. Ejecutá `POST /auth/forgot-password`:

```json
{ "email": "prueba.sprint1.01@example.test" }
```

2. Esperado: **202** y un mensaje genérico. Probá también un correo inexistente: debe responder igual.
3. Abrí la carpeta `Backend/.local/security-demo/mail/`. Buscá el JSON más reciente correspondiente a ese correo.
4. En su propiedad `url`, copiá únicamente el valor que aparece después de `token=`.
5. Ejecutá `POST /auth/reset-password`:

```json
{
  "token": "PEGAR_ACA_EL_TOKEN_DEL_ARCHIVO",
  "newPassword": "Recuperada.Prueba.2026!"
}
```

6. Esperado: **200**. Repetir el mismo token devuelve **400**; el enlace es de un solo uso.
7. El JWT que tenías antes de recuperar la cuenta debe devolver **401** en `/auth/me`.
8. La contraseña anterior falla; `Recuperada.Prueba.2026!` permite un login nuevo.

La demo escribe el correo en un archivo local; no envía un correo real. Para probar desde el frontend,
abrí la propiedad `url` completa del mismo archivo. Para Swagger, copiá únicamente el token como se indica arriba.

### I. Administración global de roles y permisos

Iniciá sesión como `demo.root` y autorizá su JWT:

1. `GET /usuarios`, `GET /roles` y `GET /permisos`: **200**.
2. `POST /roles` con `{"code":"PRUEBA_SPRINT1","name":"Rol de prueba","description":"Lectura"}`: **201**. Guardá el ID devuelto.
3. En `/permisos`, obtené los IDs de `usuarios.ver` y `roles.ver`.
4. `PUT /roles/<ID_NUEVO>/permisos` con `{"permissionIds":[1,5]}`: **200**, usando los IDs que acabás de confirmar.
5. `GET /juntas/1/roles`: el nuevo rol todavía no aparece, porque aún no fue habilitado para esa junta.
6. `PUT /juntas/1/roles` con `roleIds` que contenga **todos los roles ya habilitados más el nuevo**: **200**.
7. `GET /juntas/1/roles` ahora debe incluirlo.
8. Podés asignarlo a tu cuenta de prueba con `PUT /juntas/1/usuarios/<ID_PRUEBA>/roles` y `{"roleIds":[ID_NUEVO]}`.

El PUT de roles habilitados reemplaza la lista: conservá los existentes. Retirar un rol que todavía tiene membresías devuelve **409**.

Para probar el catálogo de permisos:

- `POST /permisos` con `{"code":"pruebas.ver","description":"Permiso de prueba"}`: **201**.
- `PATCH /permisos/<ID_DEVUELTO>` con `{"description":"Descripción actualizada"}`: **200**.
- Intentar cambiar su `code` en ese PATCH: **400**, porque el código es inmutable.

### J. Edición de cuentas y perfil

- Con tu usuario de prueba, `PATCH /auth/me` con `{"name":"Nombre corregido"}`: **200**; `/auth/me` refleja el cambio.
- Con `demo.admin_a`, `PATCH /usuarios/<ID_PRUEBA>` con `{"active":false}`: **403**, porque modificar una cuenta global requiere superadmin.
- Con `demo.root`, ese PATCH devuelve **200**. La cuenta de prueba no puede iniciar sesión y su JWT anterior deja de servir.
- Restaurá la cuenta con `{"active":true}` como root. Debe iniciar sesión nuevamente.
- Root no puede desactivar su propia cuenta ni quitarse su condición de superadmin: devuelve **409**.

### K. Límite de intentos

Login permite 10 peticiones por minuto y por IP en su ruta. Si lo superás, devuelve **429 TOO_MANY_REQUESTS**.
Si aparece mientras recorrés esta guía, esperá al menos un minuto y reintentá. No es un fallo del login.
La suite automática comprueba este comportamiento sin que tengas que generar intentos manuales.

## 6. Probar las contraseñas desde las pantallas

Probá los campos de login, **Nuevo usuario**, **Mi perfil** y cambio/recuperación de contraseña:

1. Empiezan ocultos; el ojito muestra y vuelve a ocultar sin cambiar el texto ni enviar el formulario.
2. Cada botón controla únicamente su campo y puede activarse con Tab y Enter o Espacio.
3. Las contraseñas nuevas muestran cuatro segmentos: **Muy débil**, **Débil**, **Fuerte** y **Muy fuerte**.
4. Con `1234`, la fortaleza debe ser muy débil y no se permite guardar. Se exigen 12–128 caracteres, igual que en la API.
5. La barra estima fortaleza localmente; no añade una exigencia obligatoria de símbolos o mayúsculas.
6. La confirmación muestra un cheque verde al coincidir. Si cambiás la original, vuelve a evaluarse.
7. El botón de cambio solo se habilita con longitud válida y confirmación coincidente; el perfil exige además la contraseña actual.

## 7. Pruebas automáticas y compilación

Desde la raíz del repositorio:

```powershell
npm --prefix Backend test
npm --prefix Backend run typecheck
npm --prefix Backend run build
npm --prefix Backend run smoke:security-demo
npm --prefix Frontend run build
npm --prefix Frontend run lint
$env:PLAYWRIGHT_CHANNEL="chrome"
npm --prefix Frontend run test:e2e
```

- Backend: la última ejecución aprobó **68 pruebas**. Crean bases aisladas y no utilizan Neon ni borran los datos de la demo.
- El humo necesita la demo activa en el puerto 3001. Comprueba login, perfil, acceso a A, rechazo de B, refresh y logout.
- La suite también comprueba vencimientos sin esperar 15 minutos, reutilización de refresh, concurrencia serializada,
  expiración y uso único de recuperación, invalidación por cambios externos, FK, índices y rollback si falla bitácora.
- Frontend: build y lint deben finalizar sin errores; actualmente existen avisos de lint en otros archivos y de tamaño del bundle.
- Frontend: **12 pruebas de navegador aprobadas**, incluyendo cuentas globales, permisos, membresías, sesión entre pestañas y actualización del cliente mediante HMR.
- Playwright levanta y apaga su propia API (3101) y frontend (5184), con base aislada en `Backend/.local/security-e2e/`. No reutiliza la demo manual ni sus cuentas. Usa Chrome con el comando anterior; para Chromium de Playwright, entrá a `Frontend` e instalalo con `npx playwright install chromium` y omití `PLAYWRIGHT_CHANNEL`.
- Las pruebas de concurrencia con conexiones PostgreSQL independientes, integración contra Neon y aprobación final corresponden al entorno QA.

## 8. Qué falta verificar con DBA y QA

```powershell
npm --prefix Backend run security:check
```

Mientras DBA no aplique la propuesta a development, este comando muestra `ready:false` y la lista de tablas/columnas pendientes.
Eso es una dependencia de integración conocida. No ejecutés el SQL propuesto contra Neon desde esta guía: su aplicación sigue el circuito de DBA.

Después de que DBA confirme la migración y semillas, se actualiza la introspección y se repiten los flujos contra la API real.
La conexión frontend/API ya funciona en local. Para aprobar la entrega falta repetirla contra Neon migrado,
verificar correo/expiración y concurrencia en QA, y registrar la aprobación del equipo.
