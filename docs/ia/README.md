# Módulo de Inteligencia Artificial: Asistente de IA KOFE

- Fecha: 2026-11-30
- Estado: **implementado localmente** y probado con Gemini real sobre la rama Neon **KOFE-Branch** (sin cambios de esquema). Faltan: la clave gratuita `GEMINI_API_KEY` en el servidor, la prueba con el proveedor real, el despliegue y la aceptación de QA y del beneficiario.
- Documentos: este archivo (técnico y de usuario) · [`PRUEBAS.md`](PRUEBAS.md) (evidencias y registro) · [`ACEPTACION.md`](ACEPTACION.md) (plantilla de aceptación, validación y transferencia).

> **Nota sobre el documento oficial.** El PDF «Requerimiento de incorporación del módulo de IA» no estaba en el repositorio cuando se construyó el módulo. Este se implementó según el requerimiento escrito que entregó el responsable (IA-01, IA-02, IA-03, seguridad, superadmin excluido, solo lectura). Antes de la defensa hay que compararlo con el PDF, en especial con el formato del **Anexo A** (ver `ACEPTACION.md`).

---

## 1. Qué hace

Los usuarios autorizados escriben preguntas en lenguaje natural sobre su junta y reciben una respuesta redactada por la IA, acompañada de tarjetas con cifras que salen **directamente de PostgreSQL**.

| Código | Capacidad | Responde |
|---|---|---|
| IA-01 | Resumen de abonados | Total, activos, inactivos, porcentaje de actividad y conexiones por estado |
| IA-02 | Estado de cuentas | Cuentas al día, en mora, población evaluada, fecha de corte, deuda y cuántas deben suspenderse |
| IA-03 | Recaudación por período | Total recaudado, período, fechas inicial y final, pagos válidos y desglose por método de pago |
| IA-04 | Reclamos y solicitudes | Pendientes (abiertos y en proceso) por categoría y tipo, resueltos, rechazados, registrados y atendidos en el período, días promedio de respuesta y antigüedad del pendiente más viejo |
| IA-05 | Pagos por verificar | Transferencias, depósitos y cheques pendientes: cantidad, monto, desglose por método, días del más antiguo y cuántos llevan más de 7 días |
| IA-06 | Suspensiones y reconexiones | Suspendidas ahora, sin reconectar, conexiones activas que ya alcanzan el umbral, meses de mora de la junta, y suspensiones y reconexiones del período |
| IA-07 | Resumen financiero | Saldo de cada cuenta activa y total; ingresos, gastos y resultado del período; gastos e ingresos por categoría |
| IA-08 | Estado de las conciliaciones | Vigentes, desactualizadas, reemplazadas, con diferencia y datos de la última (origen, período, estado, si cuadró) |
| IA-09 | Tarifas y reglas de la junta | Tarifas activas con precio vigente y conexiones que las usan, sectores y calles; con `juntas.ver`, día de vencimiento, meses para suspender, costos de reconexión y de conexión nueva y edad de tercera edad |
| IA-10 | Usuarios y roles | Cuentas activas, inactivas y sin rol, personas por rol; con `invitaciones.ver`, invitaciones por estado |
| IA-11 | Actividad en la bitácora | Eventos del período, personas distintas, eventos por módulo y por tipo de acción, último evento |
| IA-12 | Guía de uso del sistema | Pasos para hacer una tarea (menú, botones, permiso que exige y si el rol lo tiene). No consulta datos |

Con esto el asistente cubre los módulos de la Tabla I del informe de QA del 24 de noviembre. Quedan fuera los mismos temas que esa versión: distribución de agua, interrupciones, mantenimientos y asambleas. El asistente tampoco hace registros: para eso explica los pasos con IA-12.

## 2. Arquitectura

```
Navegador (React)                Backend (Fastify)                                   Proveedor IA        PostgreSQL
─────────────────                ─────────────────                                   ────────────        ──────────
/asistente-ia  ── POST /juntas/:id/ia/consultas ──▶ 1. sesión + no superadmin + su junta activa  ───────────▶ (transacción corta)
 (pregunta + historial texto)                      2. capacidades permitidas para la cuenta
                                                   3. El modelo recibe SOLO las funciones permitidas ──▶ elige función
                                                   4. por cada función: sesión, permisos, junta y
                                                      argumentos (Zod estricto) otra vez ──────────────────────────▶ SELECT fijo y parametrizado
                                                   5. resultados ──────────────────────────────────▶ redacta respuesta
                       ◀── {respuesta, capacidades[datos reales], estado} ──
```

**Principio central:** el modelo **interpreta** la pregunta y **redacta** la respuesta, pero **no tiene acceso a la base de datos**. Solo puede pedir una de tres funciones del backend (lista cerrada). El backend ejecuta la función con la junta que resolvió el servidor y devuelve los datos. Las tarjetas que ve el usuario se arman con esos datos, no con el texto del modelo.

### Componentes

| Capa | Archivo | Función |
|---|---|---|
| Backend | `Backend/src/modules/ia/ia.catalogo.ts` | Catálogo versionado (1.0.0): código, nombre, descripción, versión, permisos, función, esquema de argumentos y ejemplos |
| Backend | `Backend/src/modules/ia/ia.repository.ts` | Las tres consultas SQL de solo lectura y la resolución de períodos |
| Backend | `Backend/src/modules/ia/ia.gemini.ts` | Proveedor Google Gemini (traduce la conversación a `generateContent` y de vuelta; maneja errores, cuota gratuita y bloqueos de seguridad) |
| Backend | `Backend/src/modules/ia/ia.interprete.ts` | Bucle con el modelo (llamadas a funciones): instrucciones de sistema, herramientas, ejecución controlada y manejo de errores del proveedor |
| Backend | `Backend/src/modules/ia/ia.routes.ts` | Endpoints, autenticación, autorización por función y límite de peticiones |
| Backend | `Backend/src/modules/ia/ia.schema.ts` | Contratos Zod de entrada y salida (OpenAPI) |
| Frontend | `Frontend/src/pages/asistente-ia.tsx` | Pantalla del asistente |
| Frontend | `Frontend/src/components/ia/chat-ia.tsx`, `datos-ia.tsx` | Chat, sugerencias y tarjetas de datos (componentes shadcn) |
| Frontend | `Frontend/src/hooks/use-asistente-ia.ts` | Estado de la conversación temporal |
| Frontend | `Frontend/src/lib/modulos/contratos-ia.ts` | Contrato compartido; las pruebas de Backend validan sus respuestas con él |

Proveedor de IA intercambiable con `IA_PROVEEDOR`:

| Proveedor | Costo | Modelo por defecto | Implementación |
|---|---|---|---|
| **`gemini` (por defecto)** | **Gratis** (plan gratuito de Google AI Studio, con límites por minuto y por día) | `gemini-3.5-flash-lite` (estable, ~1,3 s por respuesta medido), razonamiento `MINIMAL`, un reintento si Google está saturado | `ia.gemini.ts`: REST `generateContent` sin dependencias; reenvía las `thoughtSignature` que exige Gemini |
| `anthropic` | De pago | `claude-opus-5-5`, esfuerzo `low` | SDK oficial `@anthropic-ai/sdk`; si el modelo rechaza una pregunta por sus filtros de seguridad, el servidor de Anthropic la reintenta con otro modelo (`fallbacks: "default"`) |

Los dos usan el mismo intérprete, las mismas tres funciones y las mismas validaciones: cambiar de proveedor no toca la seguridad ni la base de datos.

## 3. Reglas de negocio reutilizadas (no inventadas)

| Dato | Regla del sistema que se reutiliza |
|---|---|
| Abonado activo/inactivo | `abonados.estado` (`activo`/`inactivo`, CHECK del DBA) |
| Cuenta evaluada | Conexión `activa` o `suspendida`: las que generan mensualidades |
| Cuenta en mora | `vw_reporte_morosos` con `meses_adeudados > 0`: **la misma regla del Dashboard** (V61) |
| Deben suspenderse | `vw_reporte_morosos.candidata_suspension` (umbral de la junta) |
| Pago válido | `pagos.estado = 'registrado'` y `estado_verificacion <> 'rechazado'`: la misma regla del Dashboard |
| Fecha de hoy | `fn_hoy()`: fecha civil de Honduras, sin convertir a UTC |
| Dinero | `numeric` calculado en SQL y entregado como texto con 2 decimales |

Una prueba automática compara IA-02 con el Dashboard y deben dar la misma cifra.

## 4. Catálogo de capacidades (versión 2.0.0)

La versión 2.0.0 (2026-11-30) agrega IA-04 a IA-12. IA-01 a IA-03 siguen en 1.0.0, sin cambios. La tabla siguiente detalla las tres primeras; las nuevas:

| Código | Función | Permisos exigidos | Argumentos |
|---|---|---|---|
| IA-04 | `obtener_resumen_reclamos` | `reclamos.ver` | período opcional (sin período, el mes actual) |
| IA-05 | `obtener_pagos_por_verificar` | `cobros.ver` | ninguno |
| IA-06 | `obtener_resumen_suspensiones` | `cobros.ver` | período opcional |
| IA-07 | `obtener_resumen_financiero` | `finanzas.ver` | período opcional |
| IA-08 | `obtener_estado_conciliaciones` | `finanzas.ver` | ninguno |
| IA-09 | `obtener_tarifas_y_reglas` | `catalogos.ver` (las reglas, además `juntas.ver`) | ninguno |
| IA-10 | `obtener_resumen_usuarios` | `usuarios.ver` (las invitaciones, además `invitaciones.ver`) | ninguno |
| IA-11 | `obtener_actividad_bitacora` | `bitacora.ver` | período opcional |
| IA-12 | `obtener_guia_de_uso` | ninguno (no expone datos) | `tema` de una lista cerrada de 20 tareas (`ia.guia.ts`) |

- **Reglas reutilizadas:** pagos por verificar = `vw_pagos_sin_verificar` (pantalla «Pagos por verificar»); saldos = saldo inicial más movimientos registrados (pantalla «Cuentas»); ingresos y gastos = `vw_movimientos_financieros` («Informes»); conciliaciones = `vw_conciliaciones`; tarifa vigente y efectiva = la de `vw_conexiones_tarifa` y `fn_tarifa_conexion`; invitaciones = `vw_invitaciones`; módulo y tipo de acción de la bitácora = las mismas expresiones SQL de la pantalla Bitácora (`moduleSql`, `categoriaSql`).
- **Secciones opcionales:** si la cuenta no tiene `juntas.ver` o `invitaciones.ver`, esa parte llega en `null` y el asistente dice que el rol no puede verla.
- **Sin datos personales:** ninguna función nueva devuelve nombres, correos, DNI, descripciones de reclamos, números de recibo, referencias ni números de cuenta; solo conteos, sumas y nombres de catálogos (tarifas, roles, categorías, alias de cuentas).
- **Guía (IA-12):** el contenido es fijo en el servidor (`ia.guia.ts`). El modelo solo elige el tema y lo resume, sin inventar pasos. Si cambia una pantalla, se actualiza ese archivo y se sube la versión de IA-12.

### Capacidades 1.0.0

| Código | Función | Permisos exigidos | Argumentos | Ejemplos (hay más en el código) |
|---|---|---|---|---|
| IA-01 | `obtener_resumen_abonados` | `abonados.ver` | ninguno (objeto vacío estricto) | ¿Cuántos abonados tenemos registrados? · Dame un resumen de los abonados · ¿Qué porcentaje está activo? · ¿Cuál es el total de conexiones registradas? · ¿Cuántos clientes hay dados de baja? |
| IA-02 | `obtener_estado_cuentas` | `cobros.ver` | ninguno | ¿Cuántas cuentas están al día? · ¿Cuántas personas deben el servicio de agua? · ¿Qué porcentaje está en mora? · ¿Cómo está la morosidad? · ¿Cuántos morosos hay? |
| IA-03 | `obtener_recaudacion_periodo` | `cobros.ver` | `periodo` (hoy, ayer, esta_semana, semana_pasada, este_mes, mes_anterior, este_anio, anio_anterior) **o** `desde` y `hasta` (AAAA-MM-DD) | ¿Cuánto hemos recaudado este mes? · ¿Cuánto recaudamos ayer? · ¿Cuánto se recaudó entre el 1 y el 30 de octubre? · ¿Cuál fue la recaudación del mes anterior? |

- Cada capacidad tiene 11 o 12 formulaciones de ejemplo; el endpoint de capacidades las publica.
- **Habilitar o deshabilitar:** variable `IA_CAPACIDADES_DESHABILITADAS=IA-03`. Una capacidad apagada no se le ofrece al modelo y, si el modelo la pide de todos modos, no se ejecuta.
- **Versionado:** cambiar una capacidad o sus argumentos sube su `version` y `IA_CATALOGO_VERSION`. Cada respuesta indica la versión que usó.
- **Preguntas fuera de alcance** (datos personales, listas de nombres, registrar pagos, otra junta…): el modelo responde con amabilidad que la consulta no está disponible y no ejecuta nada.
- **Períodos:** el servidor calcula `periodo` a partir de `fn_hoy()`, con semanas de lunes a domingo. No acepta fechas futuras, rangos invertidos ni rangos de más de 10 años. Si la pregunta no dice el período, la IA pide una aclaración.

## 5. Endpoints

Ambos van bajo `API_PREFIX` y aparecen en OpenAPI (`/docs`) con la etiqueta «Asistente IA». Requieren `Authorization: Bearer <access token>` y responden con `Cache-Control: no-store`.

### `GET /juntas/:juntaId/ia/capacidades`
Devuelve el catálogo y qué capacidades puede usar la cuenta en esa junta.
```json
{ "catalogoVersion": "1.0.0", "proveedorConfigurado": true,
  "capacidades": [{ "codigo": "IA-01", "nombre": "Resumen de abonados", "descripcion": "…", "version": "1.0.0",
    "funcion": "obtener_resumen_abonados", "habilitada": true, "disponible": true, "permisos": ["abonados.ver"], "ejemplos": ["…"] }] }
```

### `POST /juntas/:juntaId/ia/consultas`
Cuerpo estricto (cualquier campo extra devuelve 400):
```json
{ "pregunta": "¿Cuánto hemos recaudado este mes?",
  "historial": [{ "rol": "usuario", "texto": "…" }, { "rol": "asistente", "texto": "…" }] }
```
`pregunta` tiene de 2 a 500 caracteres. `historial` es opcional: máximo 12 turnos, solo texto de hasta 2000 caracteres.

Respuesta 200:
```json
{ "consultaId": "uuid", "pregunta": "…", "respuesta": "Este mes se recaudaron L 1,950.00 en 13 pagos válidos…",
  "estado": "respondida | sin_datos | error_datos",
  "capacidades": [{ "codigo": "IA-03", "funcion": "obtener_recaudacion_periodo", "version": "1.0.0",
    "argumentos": { "periodo": "este_mes" },
    "datos": { "desde": "2026-11-01", "hasta": "2026-11-30", "periodo": "este_mes", "totalRecaudado": "1950.00",
      "pagosValidos": 13, "porMetodo": [{ "metodo": "efectivo", "pagos": 10, "total": "1500.00" }],
      "pendientesVerificacion": 0, "fechaCorte": "2026-11-30" } }],
  "generadaEn": "2026-11-30T20:08:00.000Z", "modelo": "claude-opus-5-5", "catalogoVersion": "1.0.0" }
```

| Código | Cuándo |
|---|---|
| 400 `VALIDATION_ERROR` | Cuerpo inválido o con campos desconocidos |
| 401 `UNAUTHORIZED` | Sin token, sesión vencida o revocada (también si se revoca a mitad de la consulta) |
| 403 `FORBIDDEN` | Superadministrador, junta ajena o inactiva, o el rol no tiene ninguna capacidad (ni `abonados.ver` ni `cobros.ver`) |
| 429 | Más de 20 consultas por minuto desde la misma IP |
| 503 `IA_NO_CONFIGURADA` | Falta la clave del proveedor (`GEMINI_API_KEY`), la clave no es válida o el modelo no existe |
| 503 `IA_NO_DISPONIBLE` | Falla la conexión con el proveedor o se agotó el límite gratuito |
| 504 `IA_TIEMPO_AGOTADO` | El proveedor no respondió dentro de `IA_TIEMPO_ESPERA_MS` |
| 200 `estado: error_datos` | Falló PostgreSQL dentro de una función: la respuesta del modelo **se descarta** y se muestra «No se pudo verificar la información…», sin cifras |

## 6. Funciones del backend

| Función | Archivo | Descripción |
|---|---|---|
| `PostgresIaRepository.resumenAbonados(juntaId)` | `ia.repository.ts` | Un SELECT sobre `abonados` y `conexiones` con `junta_id = $1`; porcentajes con `round()` en SQL |
| `PostgresIaRepository.estadoCuentas(juntaId)` | `ia.repository.ts` | Población desde `conexiones`, mora desde `vw_reporte_morosos`, deuda en `numeric` |
| `PostgresIaRepository.recaudacion(juntaId, args)` | `ia.repository.ts` | Suma, conteo y desglose por método de los pagos válidos entre `$2` y `$3` |
| `resolverPeriodo(periodo, hoy)` / `rangoRecaudacion(args, hoy)` | `ia.repository.ts` | Convierte el período en fechas civiles y valida que no sea futuro, que no esté invertido y que no pase de 10 años |
| `interpretar({...})` | `ia.interprete.ts` | Hasta 4 rondas con el modelo; solo ejecuta funciones de la lista permitida; marca `falloDatos` ante un error interno |
| `errorProveedor(error)` | `ia.interprete.ts` | Convierte los errores del SDK en códigos seguros (503/504) sin exponer el detalle interno |
| `registerIa(app, runtime, config, opciones)` | `ia.routes.ts` | Registra las rutas; `opciones.cliente` permite inyectar un proveedor de prueba |

## 7. Seguridad

| Requisito | Cómo se cumple | Prueba |
|---|---|---|
| Sesión validada en cada solicitud | `withActor` comprueba firma, sesión activa, no revocada, no vencida y usuario activo, **también antes de cada función** | S8 |
| Acceso al módulo | Todas las cuentas activas de la junta, solo en su propia junta (decisión del responsable, 2026-11-30); los permisos de datos se leen de la BD en cada petición (V23) | S3 |
| Superadmin sin acceso | Se rechaza en el servidor antes que cualquier otra cosa, aunque tenga todos los permisos; el Frontend también lo bloquea, pero solo como ayuda visual | S2 |
| Restricción por junta | `tx.authorize` exige que la junta de la URL sea la del usuario; cada SQL filtra `junta_id = $1` con ese valor; el modelo no puede indicar la junta | S5 |
| Permiso del dato | IA-01 exige `abonados.ver`; IA-02 e IA-03 exigen `cobros.ver` | S4 |
| Lista cerrada de funciones | Solo 3 herramientas; un nombre desconocido o no permitido no se ejecuta | S1, S4, S7 |
| Argumentos estrictos | Zod `strictObject`: rechaza campos desconocidos, fechas inexistentes y combinaciones inválidas | S6 |
| Sin SQL arbitrario | El modelo nunca recibe SQL; las consultas son fijas y parametrizadas | S6, S7 |
| Solo lectura | No existe ninguna herramienta de escritura; las pruebas comprueban que `pagos` y `abonados` no cambian | S6, S7 |
| Datos de otros usuarios | No hay función que devuelva personas ni nombres, solo conteos y sumas | Catálogo |
| Manipular el Frontend | El cuerpo es estricto (sin `juntaId`), el historial es solo texto y los permisos se vuelven a validar | S9, S10 |
| Credenciales | `GEMINI_API_KEY` / `ANTHROPIC_API_KEY` solo en variables del servidor; la de Gemini viaja en la cabecera `x-goog-api-key`, nunca en la URL, el Frontend ni los logs | G1 |
| Inyección de instrucciones | Las instrucciones de sistema mandan ignorar pedidos de saltarse reglas; aunque el modelo obedezca, el backend no ejecuta nada fuera de lo permitido, y si la respuesta repite las instrucciones internas se reemplaza por una segura | S7, S12 |
| Preguntas sin permiso | El usuario puede escribir lo que quiera. Lo que su rol no puede ver se contesta «Tu rol no tiene permiso para consultar…», sin cifras. Si su rol no ve ningún dato, la respuesta es fija y no se llama al modelo | S3, S4 |
| Sin cifras inventadas | Si una función falla, se descarta la respuesta del modelo; las tarjetas muestran solo datos de la BD | E3 |
| Abuso | 20 consultas/minuto por IP; cuerpo de hasta 32 KB | Configuración |
| Logs | Se registran la junta y los códigos de capacidad, **nunca** la pregunta ni las cifras | Revisión |

**Historial:** la conversación es **temporal**. Vive solo en la pestaña del navegador, no se guarda en la base de datos y se borra al cambiar de junta o de cuenta. El historial que se envía es solo texto: no se usa para autorizar nada y toda cifra se vuelve a consultar.

**Privacidad:** el texto de la pregunta, el nombre de la junta y los resultados agregados (conteos y sumas) se envían al proveedor. No se envían DNI, nombres de abonados, correos ni teléfonos. **Con el plan gratuito de Gemini, Google puede usar ese contenido para mejorar sus productos** (en el plan de pago no). Hay que informarlo al beneficiario; si no lo acepta, se usa el plan de pago de Gemini o `IA_PROVEEDOR=anthropic`.

## 8. Variables de entorno (Backend)

| Variable | Obligatoria | Valor por defecto | Descripción |
|---|---|---|---|
| `IA_PROVEEDOR` | No | `gemini` | `gemini` (gratis) o `anthropic` (de pago) |
| `GEMINI_API_KEY` | Sí, con Gemini | — | Clave gratuita de https://aistudio.google.com/apikey. Sin ella, `POST /consultas` devuelve 503 y el resto del sistema funciona igual |
| `ANTHROPIC_API_KEY` | Solo con `anthropic` | — | Clave de la API de Anthropic |
| `IA_MODELO` | No | `gemini-3.5-flash-lite` (o `claude-opus-5-5`) | Identificador del modelo. Otros gratuitos estables: `gemini-3.6-flash` y `gemini-3.8-flash` (en el plan gratuito tardaron entre 12 y 40 s por llamada) |
| `IA_TIEMPO_ESPERA_MS` | No | `45000` | Tiempo máximo de espera por llamada al proveedor (5000–120000) |
| `IA_CAPACIDADES_DESHABILITADAS` | No | vacío | Códigos separados por coma: `IA-01,IA-03` |

El Frontend no necesita variables nuevas.

## 9. Instalación local

1. `cd Backend && npm install` (agrega `@anthropic-ai/sdk`, ya declarado en `package.json`).
2. En `Backend/.env`: `GEMINI_API_KEY=<clave>`. Se obtiene gratis en https://aistudio.google.com/apikey con una cuenta de Google, sin tarjeta.
3. Base de datos: **no requiere cambios**. El módulo usa tablas, vistas y permisos que ya existen.
4. `npm run dev` (Backend) y `cd ../Frontend && npm run dev`.
5. Entrar con cualquier usuario de una junta. El menú «General» muestra **Asistente IA**.

## 10. Despliegue

Pasos para el responsable de despliegue. El agente no despliega ni toca Neon ni Render.

1. **Base de datos:** nada que aplicar.
2. **Render (servicio del Backend):** agregar `GEMINI_API_KEY` como *secret*. `IA_PROVEEDOR`, `IA_MODELO` y las demás son opcionales.
3. Desplegar el Backend. Como en este despliegue el Backend sirve el Frontend compilado, no hace falta configurar nada más ni cambiar CORS: las rutas nuevas usan el mismo origen y el mismo prefijo.
4. Verificar: `GET /health` responde 200. Con un usuario de la junta, `GET {API_PREFIX}/juntas/<id>/ia/capacidades` debe devolver `proveedorConfigurado: true`. Luego hacer una pregunta desde la pantalla.
5. **Revertir:** quitar la clave del proveedor deja el módulo en 503 sin afectar lo demás. Para desactivar una capacidad, usar `IA_CAPACIDADES_DESHABILITADAS`.


## 11. Manual de usuario

**Quién puede usarlo:** todas las cuentas activas de la junta. Cada una consulta solo lo que ya ve en el sistema: abonados con «Ver abonados»; mora, recaudación, pagos por verificar y suspensiones con «Ver cobros»; reclamos con «Ver reclamos»; finanzas y conciliaciones con «Ver finanzas»; tarifas con «Ver catálogos»; usuarios con «Ver usuarios»; bitácora con «Ver bitácora». La guía de uso está disponible para todos. Esos permisos los asigna el administrador en **Usuarios → Roles y permisos**. Puedes escribir lo que quieras; si preguntas por algo que tu rol no puede ver, el asistente te dirá «Tu rol no tiene permiso para consultar…» y no dará cifras. El superadministrador no tiene acceso: el servidor le responde 403 en ambos endpoints sin llamar al modelo, y el menú no le muestra el asistente (decisión del responsable, 2026-12-03; prueba S2).

1. En el menú lateral, sección **Asistente**, abrir **Asistente de IA KOFE**.
2. Junto al título aparece el estado: **Disponible** o **No configurado**.
3. **Preguntas sugeridas:** tocar una tarjeta (*Resumen de abonados*, *Estado de cuentas*, *Recaudación del mes*, *Resumen financiero*) la envía de inmediato.
4. **Preguntar:** escribir en el cuadro inferior y pulsar **Enter** o el botón de enviar (**Shift+Enter** agrega una línea nueva).
5. **Leer la respuesta:** arriba va el texto del asistente y debajo las tarjetas con las cifras de la base de datos, su código (IA-01…), la fecha de los datos y la etiqueta «Verificado con datos del sistema».
6. **Recaudación:** indicar el período («este mes», «ayer», «del 1 al 15 de octubre»). Si no se indica, el asistente lo pregunta.
7. **Errores:** si aparece un mensaje en rojo, usar **Reintentar**.
8. **Nueva conversación:** borra la conversación en pantalla. Cambiar de junta también la borra.
9. **Límites:** el asistente solo consulta. No registra pagos, no edita abonados, no crea usuarios ni muestra datos personales. Si le preguntas «¿cómo hago…?» (cobrar, suspender, invitar, conciliar, sacar un reporte…), te muestra los pasos, dónde está en el menú y si tu rol tiene el permiso.
10. **Períodos:** en reclamos, suspensiones, finanzas y bitácora, si no dices el período se usa el mes actual. En recaudación el asistente te pregunta el período.

## 12. Transferencia del módulo

Para el equipo que lo mantenga:
- **Agregar una capacidad:** sumar una entrada en `capacidades` (`ia.catalogo.ts`) con permisos, esquema Zod y esquema JSON; agregar el método SQL en `ia.repository.ts`, el caso en el `switch` de `ia.routes.ts`, el esquema de datos en `ia.schema.ts` y `contratos-ia.ts`, y la tarjeta en `datos-ia.tsx`. Subir la versión del catálogo y escribir sus pruebas, incluidas las de seguridad.
- **Nunca** agregar una herramienta que escriba en la base ni una que reciba SQL.
- Las pruebas usan proveedores simulados (`ProveedorDoble` y un servidor de Google falso para Gemini): corren sin red ni costo.
- **Cambiar de proveedor:** otro proveedor se agrega como una clase que implementa `ClienteMensajes` (ver `ia.gemini.ts`) y se elige en `registerIa`.
- La lista de verificación de la transferencia está en `ACEPTACION.md`.
