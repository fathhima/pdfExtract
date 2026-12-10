import { createReadStream } from 'node:fs'
import type { FastifyPluginAsync } from 'fastify'
import { env } from '../../config/env.js'
import { HttpError } from '../../errors/http-error.js'
import { requireAuth } from '../../middleware/auth.js'
import { documentIdSchema, extractRequestSchema } from './pdf.schemas.js'
import { extractPdf, findOwnedDocument, storedPdfPath, uploadPdf } from './pdf.service.js'

function validateDocumentId(value: unknown) {
  const parsed = documentIdSchema.safeParse(value)
  if (!parsed.success) {
    throw new HttpError(400, 'INVALID_DOCUMENT_ID', 'The PDF id is invalid.', parsed.error.flatten())
  }
  return parsed.data
}

function contentDisposition(disposition: 'attachment' | 'inline', filename: string) {
  const fallback = filename
    .replace(/[\\"\r\n]/g, '_')
    .replace(/[^\x20-\x7e]/g, '_')
    .trim() || 'document.pdf'
  const encodedFilename = encodeURIComponent(filename).replace(/[!'()*]/g, (character) =>
    `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  )

  return `${disposition}; filename="${fallback}"; filename*=UTF-8''${encodedFilename}`
}

function extractedFilename(originalName: string) {
  const basename = originalName.replace(/\.pdf$/i, '').trim() || 'document'
  return `${basename}-extracted.pdf`
}


export const pdfRoutes: FastifyPluginAsync = async (app) => {
  app.get('/config', async () => ({ maxFileSize: env.MAX_FILE_SIZE }))

  app.post('/upload', { preHandler: requireAuth }, async (request, reply) => {
    const document = await uploadPdf(request)
    return reply.status(201).send(document)
  })

  app.get('/:id', { preHandler: requireAuth }, async (request, reply) => {
    const documentId = validateDocumentId((request.params as { id?: unknown }).id)
    const document = await findOwnedDocument(documentId, request.auth.userId)
    const filePath = await storedPdfPath(document.storageKey)

    return reply
      .type('application/pdf')
      .header('Content-Disposition', contentDisposition('inline', document.originalName))
      .send(createReadStream(filePath))
  })

  app.post('/:id/extract', { preHandler: requireAuth }, async (request, reply) => {
    const documentId = validateDocumentId((request.params as { id?: unknown }).id)
    const parsedBody = extractRequestSchema.safeParse(request.body)
    if (!parsedBody.success) {
      throw new HttpError(
        400, 'INVALID_EXTRACT_REQUEST', 'Provide a non-empty, unique list of positive page numbers.',
        parsedBody.error.flatten(),
      )
    }

    const result = await extractPdf(documentId, request.auth.userId, parsedBody.data.pages)
    return reply
      .type('application/pdf')
      .header('Content-Disposition', contentDisposition('attachment', extractedFilename(result.originalName)))
      .send(result.bytes)
  })
}
