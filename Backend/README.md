# Backend — Junta de Agua

API HTTP del sistema de gestión de la Junta de Agua, hecha con Fastify, TypeScript y Zod.

## Requisitos

- Node.js 24 o superior

## Puesta en marcha

```bash
npm install
cp .env.example .env   # ajustar valores si hace falta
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
