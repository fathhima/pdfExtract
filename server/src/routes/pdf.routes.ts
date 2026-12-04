import { createReadStream, createWriteStream } from 'node:fs'
import { readFile, stat } from 'node:fs/promises'
import { pipeline } from 'node:stream/promises'
import type { FastifyPluginAsync } from 'fastify'
import { isValidObjectId } from 'mongoose'
import { PDFDocument } from 'pdf-lib'
import { z } from 'zod'
import { requireAuth } from '../middleware/auth.js'
import { PdfDocumentModel } from '../models/pdf-document.model.js'
import {
  createStorageKey,
  createTemporaryPath,
  deleteFileIfPresent,
  ensureUploadDirectory,
  finalPathFor,
  moveTemporaryFile,
} from '../utils/file-storage.js'
import { HttpError } from '../utils/http-error.js'

const documentIdSchema = z.string().refine(isValidObjectId, 'Document id must be a valid MongoDB id.')

const extractRequestSchema = z.object({
  pages: z
    .array(z.number().int().positive())
    .min(1, 'Select at least one page.')
    .superRefine((pages, context) => {
      if (new Set(pages).size !== pages.length) {
        context.addIssue({ code: z.ZodIssueCode.custom, message: 'Duplicate pages are not allowed.' })
      }
    }),
})

function isPasswordProtectedPdfError(error: unknown) {
  if (!(error instanceof Error)) return false
  const message = error.message.toLowerCase()
  return message.includes('encrypted') || message.includes('password')
}

function toUploadResponse(document: {
  _id: { toString(): string }
  originalName: string
  size: number
  pageCount: number
  mimeType: string
  createdAt: Date
}) {
  return {
    id: document._id.toString(),
    filename: document.originalName,
    size: document.size,
    pageCount: document.pageCount,
    mimeType: document.mimeType,
    createdAt: document.createdAt.toISOString(),
  }
}

async function removeFileAfterFailure(filePath: string | null, log: { error: (data: unknown, message: string) => void }) {
  if (!filePath) return
  try {
    await deleteFileIfPresent(filePath)
  } catch (error) {
    log.error({ err: error, filePath }, 'Could not clean up failed upload')
  }
}

async function findOwnedDocument(documentId: string, ownerId: string) {
  const document = await PdfDocumentModel.findOne({ _id: documentId, ownerId }).exec()
  if (!document) {
    // A 404 prevents revealing whether an id belongs to another account.
    throw new HttpError(404, 'PDF_NOT_FOUND', 'The PDF was not found.')
  }
  return document
}

async function storedPdfPath(storageKey: string) {
  const filePath = finalPathFor(storageKey)
  try {
    const fileStats = await stat(filePath)
    if (!fileStats.isFile()) throw new Error('Stored PDF path is not a file.')
    return filePath
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new HttpError(410, 'PDF_FILE_MISSING', 'The original PDF file is no longer available.')
    }
    throw error
  }
}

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
  app.post('/upload', { preHandler: requireAuth }, async (request, reply) => {
    const part = await request.file()
    if (!part) {
      throw new HttpError(400, 'FILE_REQUIRED', 'Provide one PDF file in the multipart field named "file".')
    }

    if (part.fieldname !== 'file') {
      part.file.resume()
      throw new HttpError(400, 'INVALID_FILE_FIELD', 'Use the multipart field named "file".')
    }

    if (part.mimetype !== 'application/pdf') {
      part.file.resume()
      throw new HttpError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Only PDF files are supported.')
    }

    const originalName = part.filename.trim() || 'document.pdf'
    if (originalName.length > 255) {
      part.file.resume()
      throw new HttpError(400, 'FILENAME_TOO_LONG', 'The filename must be 255 characters or fewer.')
    }

    let temporaryPath: string | null = null
    let finalPath: string | null = null

    try {
      await ensureUploadDirectory()
      temporaryPath = createTemporaryPath()
      await pipeline(part.file, createWriteStream(temporaryPath, { flags: 'wx' }))

      if (part.file.truncated) {
        throw new HttpError(413, 'FILE_TOO_LARGE', 'The PDF exceeds the 50 MB upload limit.')
      }

      const bytes = await readFile(temporaryPath)
      let sourcePdf: PDFDocument
      try {
        sourcePdf = await PDFDocument.load(bytes)
      } catch (error) {
        if (isPasswordProtectedPdfError(error)) {
          throw new HttpError(422, 'PASSWORD_PROTECTED_PDF', 'Password-protected PDFs are not supported.')
        }
        throw new HttpError(422, 'INVALID_PDF', 'The uploaded file is not a valid PDF.')
      }

      const pageCount = sourcePdf.getPageCount()
      if (pageCount < 1) {
        throw new HttpError(422, 'EMPTY_PDF', 'The PDF must contain at least one page.')
      }

      const { size } = await stat(temporaryPath)
      const storageKey = createStorageKey()
      finalPath = finalPathFor(storageKey)
      await moveTemporaryFile(temporaryPath, storageKey)
      temporaryPath = null

      const document = await PdfDocumentModel.create({
        ownerId: request.auth.userId,
        originalName,
        storageKey,
        mimeType: 'application/pdf',
        size,
        pageCount,
      })

      finalPath = null
      return reply.status(201).send(toUploadResponse(document))
    } catch (error) {
      await removeFileAfterFailure(temporaryPath, request.log)
      await removeFileAfterFailure(finalPath, request.log)
      throw error
    }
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
        400,
        'INVALID_EXTRACT_REQUEST',
        'Provide a non-empty, unique list of positive page numbers.',
        parsedBody.error.flatten(),
      )
    }

    const document = await findOwnedDocument(documentId, request.auth.userId)
    const outOfRangePages = parsedBody.data.pages.filter((page) => page > document.pageCount)
    if (outOfRangePages.length > 0) {
      throw new HttpError(
        400,
        'PAGE_OUT_OF_RANGE',
        'One or more selected pages do not exist in this PDF.',
        { pageCount: document.pageCount, pages: outOfRangePages },
      )
    }

    const filePath = await storedPdfPath(document.storageKey)
    let sourcePdf: PDFDocument
    try {
      sourcePdf = await PDFDocument.load(await readFile(filePath))
    } catch (error) {
      if (isPasswordProtectedPdfError(error)) {
        throw new HttpError(422, 'PASSWORD_PROTECTED_PDF', 'Password-protected PDFs are not supported.')
      }
      throw new HttpError(422, 'INVALID_STORED_PDF', 'The stored PDF can no longer be processed.')
    }

    const outputPdf = await PDFDocument.create()
    const copiedPages = await outputPdf.copyPages(
      sourcePdf,
      parsedBody.data.pages.map((page) => page - 1),
    )
    copiedPages.forEach((page) => outputPdf.addPage(page))

    const output = Buffer.from(await outputPdf.save())
    const outputFilename = extractedFilename(document.originalName)
    return reply
      .type('application/pdf')
      .header('Content-Disposition', contentDisposition('attachment', outputFilename))
      .send(output)
  })
}
