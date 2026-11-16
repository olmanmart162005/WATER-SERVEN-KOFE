export const errorStatus = {
  BAD_REQUEST: 400,
  VALIDATION_ERROR: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  TOO_MANY_REQUESTS: 429,
  PAYLOAD_TOO_LARGE: 413,
  UNSUPPORTED_MEDIA_TYPE: 415,
  INTERNAL_ERROR: 500,
  INVITACION_INVALIDA: 404,
  INVITACION_EMAIL_EXISTENTE: 409,
  INVITACION_PENDIENTE_EXISTENTE: 409,
  INVITACION_NO_PENDIENTE: 409,
  USUARIO_EN_USO: 409,
  ALMACENAMIENTO_NO_CONFIGURADO: 503,
  ALMACENAMIENTO_NO_DISPONIBLE: 502,
} as const satisfies Record<string, number>;

export type ErrorCode = keyof typeof errorStatus;

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly statusCode: number;
  readonly details?: unknown;

  constructor(code: ErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.statusCode = errorStatus[code];
    this.details = details;
  }
}
