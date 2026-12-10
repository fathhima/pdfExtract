import type { FastifyReply, FastifyRequest } from 'fastify'
import { getDatabase } from '../db/connection.js'

declare module 'fastify' {
  interface FastifyRequest {
    auth: {
      userId: string
    }
  }
}

interface AuthSessionRecord {
  sessionToken: string
  userId: { toString(): string }
  expires: Date
}

function unauthorized(reply: FastifyReply) {
  return reply.status(401).send({
    message: 'Authentication is required.',
    code: 'UNAUTHENTICATED',
  })
}

/**
 * Verifies Auth.js database sessions created by the Next.js application.
 * Auth.js keeps only an opaque token in the HttpOnly cookie; this middleware
 * resolves that token against MongoDB and exposes its stable Auth.js user id.
 */
export async function requireAuth(request: FastifyRequest, reply: FastifyReply) {
  const sessionToken =
    request.cookies['authjs.session-token'] ?? request.cookies['__Secure-authjs.session-token']
  if (!sessionToken) return unauthorized(reply)

  const session = await getDatabase().collection<AuthSessionRecord>('sessions').findOne({
    sessionToken,
    expires: { $gt: new Date() },
  })
  if (!session) return unauthorized(reply)

  request.auth = { userId: session.userId.toString() }
}
