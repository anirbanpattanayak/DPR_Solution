import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().max(65535).default(3001),
  APP_NAME: z.string().min(1).default('DPR Solution API'),
  API_PREFIX: z.string().min(1).default('api'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  DIRECT_DATABASE_URL: z.string().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  JWT_SECRET: z
    .string()
    .min(32, 'JWT_SECRET must be at least 32 characters long'),
  JWT_EXPIRES_IN: z.string().min(1).default('1d'),
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(10).max(16).default(12),
  THROTTLE_TTL: z.coerce.number().int().positive().default(60),
  THROTTLE_LIMIT: z.coerce.number().int().positive().default(20),
  CORS_ORIGIN: z.string().min(1).default('http://localhost:3000'),
  CORS_CREDENTIALS: z.preprocess((value: unknown) => {
    if (typeof value === 'string') {
      return ['true', '1', 'yes', 'on'].includes(value.trim().toLowerCase());
    }

    return value;
  }, z.boolean().default(false)),
  // Redis
  REDIS_HOST: z.string().min(1).default('localhost'),
  REDIS_PORT: z.coerce.number().int().positive().max(65535).default(6379),
  REDIS_PASSWORD: z.string().optional(),
  // Policy
  POLICY_CACHE_TTL: z.coerce.number().int().positive().default(300),
  // Scope
  SCOPE_CACHE_TTL: z.coerce.number().int().positive().default(300),
});

export type AppEnv = z.infer<typeof envSchema>;

export const validateEnv = (env: Record<string, unknown>): AppEnv => {
  const parsed = envSchema.safeParse(env);

  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue: { path: PropertyKey[]; message: string }) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');

    throw new Error(`Environment validation failed: ${issues}`);
  }

  return parsed.data;
};
