import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  APP_URL: z.string().url().default('http://localhost:5173'),
  BACKEND_PUBLIC_URL: z.string().url().optional(),
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:5173')
    .transform((rawOrigins) =>
      rawOrigins
        .split(',')
        .map((origin) => origin.trim())
        .filter((origin) => origin.length > 0),
    ),
  DATABASE_URL: z
    .string()
    .min(1)
    .default('postgresql://typepitstop:typepitstop@localhost:5432/typepitstop'),
  REDIS_URL: z.string().optional().default(''),
  JWT_SECRET: z
    .string()
    .min(32, 'JWT_SECRET must be at least 32 characters')
    .default('dev-only-jwt-secret-key-at-least-32-characters-long'),
  JWT_ISSUER: z.string().min(1).default('typepitstop-api'),
  JWT_AUDIENCE: z.string().min(1).default('typepitstop-web'),
  COOKIE_SECRET: z
    .string()
    .min(32, 'COOKIE_SECRET must be at least 32 characters')
    .default('dev-only-cookie-secret-key-at-least-32-chars-long'),
  COOKIE_SAME_SITE: z.enum(['lax', 'none']).default('lax'),
  ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().positive().default(900),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(7),
  MAILJET_API_KEY: z.string().optional().default(''),
  MAILJET_API_SECRET: z.string().optional().default(''),
  MAILJET_FROM_EMAIL: z.string().email().default('noreply@typepitstop.local'),
  MAILJET_FROM_NAME: z.string().min(1).default('TypePitStop'),
  QSTASH_URL: z.string().optional().default(''),
  QSTASH_TOKEN: z.string().optional().default(''),
  QSTASH_CURRENT_SIGNING_KEY: z.string().optional().default(''),
  QSTASH_NEXT_SIGNING_KEY: z.string().optional().default(''),
  METRICS_TOKEN: z.string().optional().default(''),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
});

export type AppEnv = z.infer<typeof envSchema>;

export const loadEnv = (rawEnv: NodeJS.ProcessEnv = process.env): AppEnv => {
  const parsed = envSchema.safeParse(rawEnv);
  if (!parsed.success) {
    const formattedErrors = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${formattedErrors}`);
  }
  return parsed.data;
};

export const env: AppEnv = loadEnv();

