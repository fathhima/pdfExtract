import cookie from '@fastify/cookie'
import cors from '@fastify/cors'
import multipart from '@fastify/multipart'
import Fastify from 'fastify'
import { env } from './config/env.js'
import { pdfRoutes } from './routes/pdf.routes.js'

function toErrorResponse(error: unknown) {
  const record = error !== null && typeof error === 'object'
    ? (error as { statusCode?: unknown; code?: unknown; message?: unknown; details?: unknown })
    : {}
  const candidateStatusCode = record.statusCode
  const statusCode = typeof candidateStatusCode === 'number' && candidateStatusCode >= 400 && candidateStatusCode < 600
    ? candidateStatusCode
    : 500
  const message = typeof record.message === 'string' ? record.message : 'Request failed.'
  const code = typeof record.code === 'string' ? record.code : undefined

  const body = {
    message: statusCode >= 500 ? 'Internal server error.' : message,
    code: code ?? (statusCode >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR'),
    ...(record.details === undefined ? {} : { details: record.details }),
  }

  return {
    statusCode,
    body,
  }
}

/**
 * Creates the HTTP application without opening a network port.
 * Keeping this separate from server.ts lets tests use Fastify's app.inject().
 */
export async function buildApp() {
  const app = Fastify({ logger: { level: env.LOG_LEVEL } })

  await app.register(cookie)
  await app.register(cors, {
    origin: env.CORS_ORIGIN,
    credentials: true,
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Accept'],
  })
  await app.register(multipart, {
    limits: {
      files: 1,
      fileSize: env.MAX_FILE_SIZE,
    },
  })

  await app.register(pdfRoutes, { prefix: '/api/pdfs' })

  app.get('/health', async () => ({ status: 'ok' as const }))

  app.setNotFoundHandler((request, reply) =>
    reply.status(404).send({
      message: `Route ${request.method} ${request.url} was not found.`,
      code: 'NOT_FOUND',
    }),
  )

  app.setErrorHandler((error, request, reply) => {
    const response = toErrorResponse(error)
    if (response.statusCode >= 500) request.log.error({ err: error }, 'Request failed')
    else request.log.warn({ err: error }, 'Request rejected')
    reply.status(response.statusCode).send(response.body)
  })

  return app
}
