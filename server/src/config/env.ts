import { config } from 'dotenv'
import { z } from 'zod'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const currentDirectory = dirname(fileURLToPath(import.meta.url))

// This resolves to server/.env from both src/config and dist/config.
config({ path: resolve(currentDirectory, '../../.env') })

const environmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65_535).default(3001),
  HOST: z.string().min(1).default('127.0.0.1'),
  CORS_ORIGIN: z.string().url().default('http://localhost:3000'),
  MAX_FILE_SIZE: z.coerce.number().int().positive().max(50 * 1024 * 1024).default(50 * 1024 * 1024),
  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']).default('info'),
  MONGODB_URI: z
    .string()
    .min(1)
    .refine(
      (value) => value.startsWith('mongodb://') || value.startsWith('mongodb+srv://'),
      'Must start with mongodb:// or mongodb+srv://',
    ),
  UPLOAD_DIR: z.string().min(1),
})

const parsedEnvironment = environmentSchema.safeParse(process.env)

if (!parsedEnvironment.success) {
  console.error('Invalid server environment variables:', parsedEnvironment.error.flatten().fieldErrors)
  throw new Error('Invalid server environment variables.')
}

export const env = parsedEnvironment.data
