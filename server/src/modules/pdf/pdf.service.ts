import { createWriteStream } from 'node:fs'
import { readFile, stat } from 'node:fs/promises'
import { pipeline } from 'node:stream/promises'
import type { FastifyRequest } from 'fastify'
import { PDFDocument } from 'pdf-lib'
import { env } from '../../config/env.js'
import { HttpError } from '../../errors/http-error.js'
import {
  createStorageKey, createTemporaryPath, deleteFileIfPresent, ensureUploadDirectory,
  finalPathFor, moveTemporaryFile,
} from '../../utils/file-storage.js'
import { PdfDocumentModel } from './pdf.model.js'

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

export async function findOwnedDocument(documentId: string, ownerId: string) {
  const document = await PdfDocumentModel.findOne({ _id: documentId, ownerId }).exec()
  if (!document) {
    // A 404 prevents revealing whether an id belongs to another account.
    throw new HttpError(404, 'PDF_NOT_FOUND', 'The PDF was not found.')
  }
  return document
}

export async function storedPdfPath(storageKey: string) {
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


export async function uploadPdf(request: FastifyRequest) {
  let temporaryPath: string | null = null
  let finalPath: string | null = null
  let originalName: string | null = null

  try {
    await ensureUploadDirectory()
    for await (const part of request.parts()) {
      if (part.type !== 'file') continue
      if (originalName !== null) {
        part.file.resume()
        throw new HttpError(400, 'MULTIPLE_FILES', 'Provide only one PDF file.')
      }
      if (part.fieldname !== 'file') {
        part.file.resume()
        throw new HttpError(400, 'INVALID_FILE_FIELD', 'Use the multipart field named "file".')
      }
      originalName = part.filename.trim() || 'document.pdf'
      if (originalName.length > 255) {
        part.file.resume()
        throw new HttpError(400, 'FILENAME_TOO_LONG', 'The filename must be 255 characters or fewer.')
      }
      if (part.mimetype !== 'application/pdf' && !originalName.toLowerCase().endsWith('.pdf')) {
        part.file.resume()
        throw new HttpError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Only PDF files are supported.')
      }

      temporaryPath = createTemporaryPath()
      await pipeline(part.file, createWriteStream(temporaryPath, { flags: 'wx' }))
      if (part.file.truncated) {
        throw new HttpError(413, 'FILE_TOO_LARGE', 'The PDF exceeds the ' + env.MAX_FILE_SIZE + '-byte upload limit.')
      }
    }

    if (!temporaryPath || originalName === null) {
      throw new HttpError(400, 'FILE_REQUIRED', 'Provide one PDF file in the multipart field named "file".')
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
    return toUploadResponse(document)
  } catch (error) {
    await removeFileAfterFailure(temporaryPath, request.log)
    await removeFileAfterFailure(finalPath, request.log)
    throw error
  }
}

export async function extractPdf(documentId: string, ownerId: string, pages: number[]) {
  const document = await findOwnedDocument(documentId, ownerId)
  const outOfRangePages = pages.filter((page) => page > document.pageCount)
  if (outOfRangePages.length > 0) {
    throw new HttpError(
      400, 'PAGE_OUT_OF_RANGE', 'One or more selected pages do not exist in this PDF.',
      { pageCount: document.pageCount, pages: outOfRangePages },
    )
  }

  const filePath = await storedPdfPath(document.storageKey)
  const bytes = await readFile(filePath)
  let sourcePdf: PDFDocument
  try {
    sourcePdf = await PDFDocument.load(bytes)
  } catch (error) {
    if (isPasswordProtectedPdfError(error)) {
      throw new HttpError(422, 'PASSWORD_PROTECTED_PDF', 'Password-protected PDFs are not supported.')
    }
    throw new HttpError(422, 'INVALID_STORED_PDF', 'The stored PDF can no longer be processed.')
  }

  const outputPdf = await PDFDocument.create()
  const copiedPages = await outputPdf.copyPages(sourcePdf, pages.map((page) => page - 1))
  copiedPages.forEach((page) => outputPdf.addPage(page))
  return { bytes: Buffer.from(await outputPdf.save()), originalName: document.originalName }
}
