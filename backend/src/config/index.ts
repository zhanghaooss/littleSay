import { config as loadEnv } from 'dotenv'
import { z } from 'zod'

loadEnv()

const envSchema = z.object({
  PORT: z
    .string()
    .optional()
    .default('3000')
    .transform((val) => parseInt(val, 10)),
  REDIS_URL: z.string().url().optional().default('redis://localhost:6379'),
  SQLITE_PATH: z.string().optional().default('./data/app.db'),
  NODE_ENV: z.enum(['development', 'production', 'test']).optional().default('development'),
})

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  console.error('Invalid environment variables:')
  console.error(parsed.error.flatten().fieldErrors)
  process.exit(1)
}

export const config = {
  port: parsed.data.PORT,
  redisUrl: parsed.data.REDIS_URL,
  sqlitePath: parsed.data.SQLITE_PATH,
  nodeEnv: parsed.data.NODE_ENV,
  isDev: parsed.data.NODE_ENV === 'development',
  isProd: parsed.data.NODE_ENV === 'production',
} as const
