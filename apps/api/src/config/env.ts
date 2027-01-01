import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

// Load apps/api/.env reliably regardless of working directory (root vs apps/api).
const envPath = fileURLToPath(new URL('../../.env', import.meta.url));
dotenv.config({ path: envPath });

const optionalNonEmpty = z
  .string()
  .optional()
  .transform((v) => (v && v.trim().length > 0 ? v.trim() : undefined));

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(0),
  DEMO_MODE: z
    .string()
    .optional()
    .transform((v) => v?.trim().toLowerCase() === 'true'),
  WEB_URL: z.string().default('http://localhost:5173'),
  API_URL: z.string().default('http://localhost:4000'),

  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  DIRECT_URL: optionalNonEmpty,
  DATABASE_URL_TEST: optionalNonEmpty,

  JWT_ACCESS_SECRET: optionalNonEmpty,
  JWT_REFRESH_SECRET: optionalNonEmpty,
  GOOGLE_CLIENT_ID: optionalNonEmpty,
  GOOGLE_CLIENT_SECRET: optionalNonEmpty,
  GITHUB_CLIENT_ID: optionalNonEmpty,
  GITHUB_CLIENT_SECRET: optionalNonEmpty,
  LINKEDIN_CLIENT_ID: optionalNonEmpty,
  LINKEDIN_CLIENT_SECRET: optionalNonEmpty,

  RESEND_API_KEY: optionalNonEmpty,
  EMAIL_FROM: optionalNonEmpty,

  CLOUDINARY_CLOUD_NAME: optionalNonEmpty,
  CLOUDINARY_API_KEY: optionalNonEmpty,
  CLOUDINARY_API_SECRET: optionalNonEmpty,

  AI_PROVIDER: z.enum(['gemini', 'openai', 'anthropic']).default('gemini'),
  AI_API_KEY: optionalNonEmpty,
  AI_MODEL: optionalNonEmpty,
  TAVILY_API_KEY: optionalNonEmpty,
  SENTRY_DSN: optionalNonEmpty,

  RAZORPAY_KEY_ID: optionalNonEmpty,
  RAZORPAY_KEY_SECRET: optionalNonEmpty,
  RAZORPAY_WEBHOOK_SECRET: optionalNonEmpty,
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  throw new Error('Invalid environment configuration. Check apps/api/.env');
}

export const env = parsed.data;

export function isDemoModeEnabled(): boolean {
  if (process.env.DEMO_MODE !== undefined) {
    return process.env.DEMO_MODE.trim().toLowerCase() === 'true';
  }
  return env.DEMO_MODE;
}

export function getActiveDatabaseUrl(): string {
  if (env.NODE_ENV === 'test' && env.DATABASE_URL_TEST) {
    return env.DATABASE_URL_TEST;
  }
  return env.DATABASE_URL;
}
