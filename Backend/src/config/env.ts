import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().min(1).default('0.0.0.0'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:5173')
    .transform((value) =>
      value
        .split(',')
        .map((origin) => origin.trim())
        .filter((origin) => origin.length > 0),
    )
    .pipe(z.array(z.url()).min(1)),
  BODY_LIMIT: z.coerce.number().int().positive().default(1048576),
  EXPOSE_ERRORS: z.enum(['true', 'false']).default('false'),
});

export type AppConfig = {
  nodeEnv: 'development' | 'test' | 'production';
  host: string;
  port: number;
  corsOrigins: string[];
  bodyLimit: number;
  exposeErrors: boolean;
};

export function loadConfig(env: NodeJS.ProcessEnv): AppConfig {
  const result = envSchema.safeParse(env);

  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Configuración inválida: ${problems}`);
  }

  const { NODE_ENV, HOST, PORT, CORS_ORIGINS, BODY_LIMIT, EXPOSE_ERRORS } = result.data;
  return {
    nodeEnv: NODE_ENV,
    host: HOST,
    port: PORT,
    corsOrigins: CORS_ORIGINS,
    bodyLimit: BODY_LIMIT,
    exposeErrors: EXPOSE_ERRORS === 'true',
  };
}
