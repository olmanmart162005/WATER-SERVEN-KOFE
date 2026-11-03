import type { FastifyError, FastifyInstance, FastifyReply } from 'fastify';
import { hasZodFastifySchemaValidationErrors } from 'fastify-type-provider-zod';
import { AppError, errorStatus, type ErrorCode } from './app-error.js';
import type { ErrorResponse } from './error-schema.js';

type ErrorHandlingOptions = {
  /** Si es verdadero, los errores 500 incluyen el mensaje original en `details`. Nunca en producción. */
  exposeInternalErrors: boolean;
};

const fastifyCodeMap: Record<string, ErrorCode> = {
  FST_ERR_CTP_INVALID_MEDIA_TYPE: 'UNSUPPORTED_MEDIA_TYPE',
  FST_ERR_CTP_BODY_TOO_LARGE: 'PAYLOAD_TOO_LARGE',
  FST_ERR_CTP_EMPTY_JSON_BODY: 'BAD_REQUEST',
};

const defaultMessages: Partial<Record<ErrorCode, string>> = {
  UNSUPPORTED_MEDIA_TYPE: 'Tipo de contenido no soportado',
  PAYLOAD_TOO_LARGE: 'El cuerpo de la petición es demasiado grande',
  BAD_REQUEST: 'Petición mal formada',
};

function send(reply: FastifyReply, code: ErrorCode, message: string, details?: unknown) {
  const body: ErrorResponse = { error: { code, message } };
  if (details !== undefined) body.error.details = details;
  return reply.status(errorStatus[code]).send(body);
}

export type ValidationDetail = { path: string; message: string };

/** Convierte los errores de Zod en `{ path, message }`, con `path` como "body.nombre" o "querystring.page". */
function toValidationDetails(error: {
  validation: Array<{ instancePath: string; message?: string }>;
  validationContext?: string;
}): ValidationDetail[] {
  const location = error.validationContext ?? 'body';
  return error.validation.map((issue) => ({
    path: [location, ...issue.instancePath.split('/').filter(Boolean)].join('.'),
    message: issue.message ?? 'Valor inválido',
  }));
}

export function registerErrorHandling(app: FastifyInstance, opts: ErrorHandlingOptions): void {
  app.setNotFoundHandler((request, reply) =>
    send(reply, 'NOT_FOUND', `Ruta no encontrada: ${request.method} ${request.url}`),
  );

  app.setErrorHandler((error: FastifyError, request, reply) => {
    if (error instanceof AppError) {
      return send(reply, error.code, error.message, error.details);
    }

    if (hasZodFastifySchemaValidationErrors(error)) {
      return send(reply, 'VALIDATION_ERROR', 'Datos de entrada inválidos', toValidationDetails(error));
    }

    const mapped = error.code ? fastifyCodeMap[error.code] : undefined;
    if (mapped) {
      return send(reply, mapped, defaultMessages[mapped] ?? error.message);
    }

    if (error.statusCode === 400) {
      return send(
        reply,
        'BAD_REQUEST',
        'Petición mal formada',
        opts.exposeInternalErrors ? { message: error.message } : undefined,
      );
    }

    request.log.error(error);
    return send(
      reply,
      'INTERNAL_ERROR',
      'Ocurrió un error interno',
      opts.exposeInternalErrors ? { message: error.message } : undefined,
    );
  });
}
