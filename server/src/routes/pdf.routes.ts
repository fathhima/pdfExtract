import { createWriteStream } from 'node:fs'
import { readFile, stat } from 'node:fs/promises'
import { pipeline } from 'node:stream/promises'
import type { FastifyPluginAsync } from 'fastify'
import { PDFDocument } from 'pdf-lib'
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
}
