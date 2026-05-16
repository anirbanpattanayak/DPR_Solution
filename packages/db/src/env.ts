import { z } from 'zod';

const pgUrlPattern = /^postgres(?:ql)?:\/\//i;

export const dbEnvSchema = z.object({
  DATABASE_URL: z
    .string()
    .min(1, 'DATABASE_URL is required')
    .refine((value) => pgUrlPattern.test(value), 'DATABASE_URL must be a PostgreSQL connection string'),
  DIRECT_DATABASE_URL: z
    .string()
    .refine((value) => !value || pgUrlPattern.test(value), 'DIRECT_DATABASE_URL must be a PostgreSQL connection string')
    .optional(),
});

export type DbEnv = z.infer<typeof dbEnvSchema>;

export function loadDbEnv(source: NodeJS.ProcessEnv = process.env): DbEnv {
  return dbEnvSchema.parse(source);
}
