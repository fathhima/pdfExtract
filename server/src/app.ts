import cookie from '@fastify/cookie'
import cors from '@fastify/cors'
import multipart from '@fastify/multipart'
import Fastify from 'fastify'
import { env } from './config/env.js'
import { createErrorHandler } from './errors/error-handler.js'
import { pdfRoutes } from './modules/pdf/pdf.routes.js'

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
    exposedHeaders: ['Content-Disposition'],
  })
  // Cookies are shared across subdomains, so reject cross-origin mutations.
  app.addHook('onRequest', async (request, reply) => {
    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method) && request.headers.origin !== env.CORS_ORIGIN) {
      return reply.status(403).send({ message: 'Request origin is not allowed.', code: 'INVALID_ORIGIN' })
    }
  })
  await app.register(multipart, {
    limits: {
      files: 1,
      fileSize: env.MAX_FILE_SIZE,
    },
  })

  app.setErrorHandler(createErrorHandler(app))
  await app.register(pdfRoutes, { prefix: '/api/pdfs' })

  app.get('/health', async () => ({ status: 'ok' as const }))

  app.setNotFoundHandler((request, reply) =>
    reply.status(404).send({
      message: `Route ${request.method} ${request.url} was not found.`,
      code: 'NOT_FOUND',
    }),
  )

  return app
}
