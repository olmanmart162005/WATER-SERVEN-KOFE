import { z } from 'zod';

const emptyAsUnset = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema);

const isOrigin = (value: string) => {
  try {
    const url = new URL(value);
    return (url.protocol === 'http:' || url.protocol === 'https:') && url.origin === value;
  } catch {
    return false;
  }
};

const envSchema = z.object({
  NODE_ENV: emptyAsUnset(z.enum(['development', 'test', 'production']).default('development')),
  HOST: emptyAsUnset(z.string().min(1).default('0.0.0.0')),
  PORT: emptyAsUnset(z.coerce.number().int().min(1).max(65535).default(3000)),
  CORS_ORIGINS: emptyAsUnset(
    z
    .string()
    .default('http://localhost:5173')
    .transform((value) =>
      value
        .split(',')
        .map((origin) => origin.trim())
        .filter((origin) => origin.length > 0),
    )
    .pipe(
      z
        .array(z.string().refine(isOrigin, 'Debe ser un origen http(s) sin ruta ni barra final'))
        .min(1),
    ),
  ),
  BODY_LIMIT: emptyAsUnset(z.coerce.number().int().positive().default(1048576)),
  EXPOSE_ERRORS: emptyAsUnset(z.enum(['true', 'false']).default('false')),
  API_PREFIX: z.string().regex(/^(?:\/[A-Za-z0-9._~-]+)*$/, 'Debe estar vacío o ser una ruta sin espacios ni barra final').optional(),
  FRONTEND_DIST: emptyAsUnset(z.string().min(1).optional()),
  TRUST_PROXY: emptyAsUnset(z.enum(['true','false']).optional()),
  REGISTRO_JUNTAS_HABILITADO: emptyAsUnset(z.enum(['true','false']).optional()),
});

export type AppConfig = {
  nodeEnv: 'development' | 'test' | 'production';
  host: string;
  port: number;
  corsOrigins: string[];
  bodyLimit: number;
  exposeErrors: boolean;
  apiPrefix?: string;
  frontendDist?: string;
  trustProxy?: boolean;
  registroJuntasHabilitado?: boolean;
};

export function loadConfig(env: NodeJS.ProcessEnv): AppConfig {
  const result = envSchema.safeParse(env);

  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Configuración inválida: ${problems}`);
  }

  const { NODE_ENV, HOST, PORT, CORS_ORIGINS, BODY_LIMIT, EXPOSE_ERRORS, API_PREFIX, FRONTEND_DIST, TRUST_PROXY } = result.data;
  return {
    nodeEnv: NODE_ENV,
    host: HOST,
    port: PORT,
    corsOrigins: CORS_ORIGINS,
    bodyLimit: BODY_LIMIT,
    exposeErrors: EXPOSE_ERRORS === 'true',
    ...(API_PREFIX ? { apiPrefix: API_PREFIX } : {}),
    ...(FRONTEND_DIST ? { frontendDist: FRONTEND_DIST } : {}),
    ...(TRUST_PROXY !== undefined ? { trustProxy: TRUST_PROXY === 'true' } : {}),
    ...(result.data.REGISTRO_JUNTAS_HABILITADO !== undefined ? { registroJuntasHabilitado: result.data.REGISTRO_JUNTAS_HABILITADO === 'true' } : {}),
  };
}
