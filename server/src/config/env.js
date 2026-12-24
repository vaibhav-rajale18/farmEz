import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const booleanString = z
  .enum(['true', 'false'])
  .default('false')
  .transform((val) => val === 'true');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  MONGO_URI: z.string().min(1, 'MONGO_URI is required'),
  MONGO_MAX_RETRIES: z.coerce.number().int().min(1).max(20).default(5),
  MONGO_RETRY_DELAY_MS: z.coerce.number().int().min(100).max(30000).default(2000),

  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(16, 'JWT_REFRESH_SECRET must be at least 16 characters'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),

  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  COOKIE_SECURE: booleanString,
  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),

  LOGIN_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(15 * 60 * 1000),
  LOGIN_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(10),

  AI_CHATBOT_API_URL: z
    .string()
    .url('AI_CHATBOT_API_URL must be a valid URL')
    .default('https://dummy-ai-api.farmez.local/v1/chat'),
  AI_CHATBOT_API_KEY: z.string().optional().default(''),
  AI_CHATBOT_MODE: z.enum(['auto', 'mock', 'live']).default('auto'),
  AI_CHATBOT_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60000).default(8000),

  MANDI_API_URL: z.string().optional().default(''),
  MANDI_API_KEY: z.string().optional().default(''),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((issue) => `  - ${issue.path.join('.') || 'env'}: ${issue.message}`)
    .join('\n');
  console.error(`Invalid environment configuration:\n${issues}`);
  process.exit(1);
}

const allowedOrigins = parsed.data.CLIENT_ORIGIN.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

export const env = Object.freeze({
  ...parsed.data,
  isProduction: parsed.data.NODE_ENV === 'production',
  isDevelopment: parsed.data.NODE_ENV === 'development',
  isTest: parsed.data.NODE_ENV === 'test',
  allowedOrigins,
});
