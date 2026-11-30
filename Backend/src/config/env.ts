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
  AWS_ENDPOINT_URL_S3: emptyAsUnset(z.url().optional()),
  AWS_ACCESS_KEY_ID: emptyAsUnset(z.string().min(1).optional()),
  AWS_SECRET_ACCESS_KEY: emptyAsUnset(z.string().min(1).optional()),
  AWS_REGION: emptyAsUnset(z.string().min(1).optional()),
  FOTOS_PERFIL_BUCKET: emptyAsUnset(z.string().min(3).max(63).default('fotos-perfil')),
  SELLOS_BUCKET: emptyAsUnset(z.string().min(3).max(63).default('sellos-juntas')),
  // Asistente de IA: sin la clave del proveedor elegido el módulo responde 503 y el resto de la API sigue igual.
  IA_PROVEEDOR: emptyAsUnset(z.enum(['gemini', 'anthropic']).default('gemini')),
  GEMINI_API_KEY: emptyAsUnset(z.string().min(1).optional()),
  ANTHROPIC_API_KEY: emptyAsUnset(z.string().min(1).optional()),
  IA_MODELO: emptyAsUnset(z.string().regex(/^[a-z0-9.-]+$/, 'Identificador de modelo inválido').optional()),
  IA_TIEMPO_ESPERA_MS: emptyAsUnset(z.coerce.number().int().min(5000).max(120000).default(45000)),
  IA_CAPACIDADES_DESHABILITADAS: emptyAsUnset(z.string().default('').transform((v) => v.split(',').map((c) => c.trim()).filter(Boolean))
    .pipe(z.array(z.enum(['IA-01', 'IA-02', 'IA-03'])))),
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
  fotosPerfil?: FotosPerfilConfig;
  /** Sello de la junta para los recibos: mismo almacenamiento y credenciales que las fotos de perfil, otro bucket. */
  sellosRecibo?: FotosPerfilConfig;
  /** Asistente de IA; solo existe con ANTHROPIC_API_KEY. */
  ia?: IaConfig;
};
export type IaConfig = { proveedor: 'gemini' | 'anthropic'; apiKey: string; modelo: string; tiempoEsperaMs: number; deshabilitadas: string[] };
/** Modelo por defecto de cada proveedor: Gemini en su plan gratuito (estable), Claude de pago. */
export const modeloPorDefecto = { gemini: 'gemini-3.5-flash-lite', anthropic: 'claude-opus-5-5' } as const;
export type FotosPerfilConfig = { endpoint:string;accessKeyId:string;secretAccessKey:string;region:string;bucket:string };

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
    ...(result.data.AWS_ENDPOINT_URL_S3 && result.data.AWS_ACCESS_KEY_ID && result.data.AWS_SECRET_ACCESS_KEY && result.data.AWS_REGION ? {
      fotosPerfil:{endpoint:result.data.AWS_ENDPOINT_URL_S3,accessKeyId:result.data.AWS_ACCESS_KEY_ID,secretAccessKey:result.data.AWS_SECRET_ACCESS_KEY,
        region:result.data.AWS_REGION,bucket:result.data.FOTOS_PERFIL_BUCKET},
      sellosRecibo:{endpoint:result.data.AWS_ENDPOINT_URL_S3,accessKeyId:result.data.AWS_ACCESS_KEY_ID,secretAccessKey:result.data.AWS_SECRET_ACCESS_KEY,
        region:result.data.AWS_REGION,bucket:result.data.SELLOS_BUCKET},
    } : {}),
    ...(() => {
      const proveedor = result.data.IA_PROVEEDOR;
      const apiKey = proveedor === 'gemini' ? result.data.GEMINI_API_KEY : result.data.ANTHROPIC_API_KEY;
      return apiKey ? { ia: { proveedor, apiKey, modelo: result.data.IA_MODELO ?? modeloPorDefecto[proveedor],
        tiempoEsperaMs: result.data.IA_TIEMPO_ESPERA_MS, deshabilitadas: result.data.IA_CAPACIDADES_DESHABILITADAS } } : {};
    })(),
  };
}
