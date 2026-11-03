# Backend — Junta de Agua

API HTTP del sistema de gestión de la Junta de Agua, hecha con Fastify, TypeScript y Zod.

## Requisitos

- Node.js 24 o superior

## Puesta en marcha

```bash
npm ci
cp .env.example .env   # ajustar valores si hace falta
npm run security:key
npm run security:check # requiere que DBA haya aplicado la propuesta de seguridad
npm run dev            # servidor con recarga automática en http://localhost:3000
```

## Scripts

| Script              | Qué hace                                                  |
| ------------------- | --------------------------------------------------------- |
| `npm run dev`       | Levanta el servidor en desarrollo, con recarga automática |
| `npm run build`     | Compila TypeScript a `dist/`                              |
| `npm start`         | Ejecuta la versión compilada                              |
| `npm test`          | Corre las pruebas (Vitest)                                |
| `npm run typecheck` | Revisa los tipos sin compilar                             |
| `npm run db:pull` | Obtiene el esquema de Neon y normaliza los imports para NodeNext |
| `npm run db:check` | Comprueba la conexión y cuenta tablas y columnas en una transacción de lectura |
| `npm run security:key` | Genera JWT_SECRET local si falta, sin imprimirlo |
| `npm run security:check` | Comprueba la disponibilidad de tablas y columnas de la propuesta DBA |
| `npm run dev:security-demo` | API funcional en 127.0.0.1:3001 con PostgreSQL embebido y datos sintéticos |
| `npm run smoke:security-demo` | Humo HTTP de la demo que debe estar ejecutándose |

## Variables de entorno

| Variable       | Por defecto             | Descripción                                    |
| -------------- | ----------------------- | ---------------------------------------------- |
| `NODE_ENV`     | `development`           | `development`, `test` o `production`           |
| `HOST`         | `0.0.0.0`               | Dirección donde escucha el servidor            |
| `PORT`         | `3000`                  | Puerto                                         |
| `CORS_ORIGINS` | `http://localhost:5173` | Orígenes permitidos, separados por comas y sin barra final |
| `BODY_LIMIT`   | `1048576`               | Tamaño máximo del cuerpo de la petición, bytes |
| `EXPOSE_ERRORS` | `false`                | `true` muestra el mensaje interno en los 500; solo para depurar en local |

Si alguna variable es inválida, el servidor no arranca y muestra cuál es.

## Base de datos (Neon + Drizzle)

Después de clonar, ejecutar `npm ci` en `Backend/`. Agregar a `.env` las conexiones de la rama
`development`: `DATABASE_URL` con pooling para la aplicación y `DATABASE_URL_DIRECT` directa
para introspección. `.env` está excluido de Git; `.env.example` contiene los nombres de las variables.
Los comandos de base de datos comprueban sus variables al ejecutarse; `/health` y las pruebas
de la API base pueden ejecutarse sin una conexión configurada.

```bash
npm run db:check
npm run db:pull
npm run typecheck
npm run build
npm test
```

`drizzle.config.ts` limita la introspección al esquema `public`. Las definiciones generadas
están en `src/db/generated/`. Después de `pull`, el normalizador consulta `pg_constraint` y
`pg_index` mediante una transacción de lectura para preservar el orden de las FK compuestas
y las expresiones de los índices. También genera relaciones con imports `.js` para NodeNext.
`catalog-constraints.json` conserva los metadatos comparados. Las pruebas verifican todas las
FK TypeScript y reconstruyen las tablas, restricciones e índices en PostgreSQL embebido.
Los cambios estructurales se coordinan con DBA,
se aplican mediante SQL versionado en desarrollo y después se vuelve a obtener el esquema.
Los archivos SQL y snapshots que produce la introspección son artefactos locales de referencia;
no se aplicaron a Neon. Este proyecto no incluye scripts `db:push` o `db:migrate`.

`src/db/client.ts` exporta `createDatabase(connectionString)`, que devuelve `{ db, pool }`,
para los módulos que usen el esquema Drizzle. Seguridad utiliza SQL parametrizado y transacciones
mediante `pg`, con su propio pool compartido y cierre en `onClose`; sus tablas propuestas todavía
no forman parte de la introspección de Neon. `server.ts` activa seguridad cuando se configura
`DATABASE_URL` o `JWT_SECRET` y exige ambos valores y la migración DBA. La API base y sus pruebas
pueden construirse con `buildApp` sin dependencias de seguridad. Producción siempre exige seguridad.

El contrato, endpoints, permisos y pendientes de integración están en [SECURITY.md](SECURITY.md).
La guía paso a paso para probar Swagger y las pantallas está en [PRUEBAS_MANUALES_SPRINT1.md](PRUEBAS_MANUALES_SPRINT1.md).
La solicitud para DBA está en [database/proposals/SOLICITUD_DBA_SPRINT1.md](database/proposals/SOLICITUD_DBA_SPRINT1.md).

Verificación del 3 de noviembre de 2026: la rama de desarrollo expone 37 tablas y 293 columnas,
en coincidencia con el diccionario recibido. La comprobación consulta metadatos y no imprime credenciales.

## Documentación de la API

Con el servidor corriendo:

- Interfaz interactiva: <http://localhost:3000/docs>
- Especificación OpenAPI (JSON): <http://localhost:3000/docs/json>

## Formato de errores

Todas las respuestas de error tienen la misma forma:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Datos de entrada inválidos", "details": [] } }
```

| Código                   | HTTP | Cuándo                                                |
| ------------------------ | ---- | ----------------------------------------------------- |
| `BAD_REQUEST`            | 400  | Petición mal formada (por ejemplo, JSON inválido)     |
| `VALIDATION_ERROR`       | 400  | Los datos no cumplen el esquema Zod de la ruta        |
| `UNAUTHORIZED`           | 401  | Falta autenticación                                   |
| `FORBIDDEN`              | 403  | Sin permisos                                          |
| `NOT_FOUND`              | 404  | La ruta o el recurso no existe                        |
| `CONFLICT`               | 409  | El recurso ya existe o choca con otro                 |
| `TOO_MANY_REQUESTS`      | 429  | Se superó el límite de intentos de autenticación       |
| `PAYLOAD_TOO_LARGE`      | 413  | El cuerpo supera `BODY_LIMIT`                         |
| `UNSUPPORTED_MEDIA_TYPE` | 415  | El `Content-Type` no es JSON                          |
| `INTERNAL_ERROR`         | 500  | Error inesperado; sin detalles salvo `EXPOSE_ERRORS=true` |

En `VALIDATION_ERROR`, `details` es una lista de `{ path, message }`, donde `path` indica el campo, por ejemplo `body.nombre` o `querystring.page`.

Para devolver un error desde una ruta se lanza un `AppError`:

```ts
import { AppError } from '../errors/app-error.js';

throw new AppError('NOT_FOUND', 'Abonado no encontrado');
```

## Cómo agregar una ruta

Cada módulo de rutas es un plugin `FastifyPluginAsyncZod` que declara sus esquemas Zod. Esos esquemas validan la entrada, filtran la salida y generan la documentación OpenAPI.

```ts
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { errorResponseSchema } from '../errors/error-schema.js';

export const abonadoRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get(
    '/abonados/:id',
    {
      schema: {
        tags: ['Abonados'],
        summary: 'Obtener un abonado',
        params: z.object({ id: z.coerce.number().int().positive() }),
        response: {
          200: z.object({ id: z.number(), nombre: z.string() }),
          404: errorResponseSchema,
        },
      },
    },
    async (request) => {
      // request.params.id ya es un número válido
    },
  );
};
```

Luego se registra en `src/app.ts`, después de `registerOpenApi`.

## Estructura

```
src/
  server.ts            punto de entrada
  app.ts               arma la aplicación (buildApp)
  config/env.ts        variables de entorno validadas
  errors/              AppError, esquema y manejador de errores
  plugins/             CORS y OpenAPI
  routes/              rutas de la API
test/                  pruebas con app.inject()
```
