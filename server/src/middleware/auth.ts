import type { FastifyReply, FastifyRequest } from 'fastify'
import { env } from '../config/env.js'

declare module 'fastify' {
  interface FastifyRequest {
    auth: {
      userId: string
    }
  }
}

/**
 * Temporary Phase 3 authentication boundary.
 *
 * It intentionally matches the id used by the frontend development adapter.
 * Phase 5 will replace its internals with Auth.js session validation, while
 * routes can continue to depend on request.auth.userId unchanged.
 */
export async function requireAuth(request: FastifyRequest, reply: FastifyReply) {
  if (env.NODE_ENV === 'production') {
    return reply.status(503).send({
      message: 'Authentication has not been configured for production.',
      code: 'AUTH_NOT_CONFIGURED',
    })
  }

  request.auth = { userId: 'development-user' }
}
