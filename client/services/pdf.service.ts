import { ApiError, requestBinary, requestJson, uploadMultipart } from '@/services/api'
import type {
  ExtractPdfRequest,
  PdfBinary,
  PdfDocumentMeta,
  UploadOptions,
  UploadPdfResponse,
} from '@/types/pdf'

/**
 * Accepts common Fastify/Mongoose response shapes (`{ data }`, `_id`, `originalName`)
 * so UI components only ever see `PdfDocumentMeta`.
 */
function normalizeDocument(raw: unknown, file?: File): PdfDocumentMeta {
  const root = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const record = (
    root.data && typeof root.data === 'object' ? root.data : root
  ) as Record<string, unknown>

  const id = record.id ?? record._id
  if (typeof id !== 'string' || id.length === 0) {
    throw new ApiError('The server response did not include a document id.', 500, 'INVALID_RESPONSE')
  }

  const filename =
    (typeof record.filename === 'string' && record.filename) ||
    (typeof record.originalName === 'string' && record.originalName) ||
    file?.name ||
    'document.pdf'

  return {
    id,
    filename,
    size: typeof record.size === 'number' ? record.size : (file?.size ?? 0),
    pageCount: typeof record.pageCount === 'number' ? record.pageCount : undefined,
    mimeType: typeof record.mimeType === 'string' ? record.mimeType : file?.type,
    createdAt: typeof record.createdAt === 'string' ? record.createdAt : undefined,
  }
}

function validatePages(pages: number[]) {
  if (pages.length === 0) {
    throw new ApiError('Select at least one page to extract.', 400, 'NO_PAGES_SELECTED')
  }
  if (pages.some((page) => !Number.isInteger(page) || page < 1)) {
    throw new ApiError('Page numbers must be positive integers.', 400, 'INVALID_PAGES')
  }
}

export const pdfService = {
  getConfig() {
    return requestJson<{ maxFileSize: number }>('/api/pdfs/config')
  },

  async upload(file: File, options?: UploadOptions): Promise<UploadPdfResponse> {
    const formData = new FormData()
    formData.append('file', file, file.name)
    const raw = await uploadMultipart<unknown>('/api/pdfs/upload', formData, options)
    return normalizeDocument(raw, file)
  },

  getFile(id: string, signal?: AbortSignal): Promise<PdfBinary> {
    return requestBinary(`/api/pdfs/${encodeURIComponent(id)}`, {
      headers: { Accept: 'application/pdf' },
      signal,
    })
  },

  extract(id: string, payload: ExtractPdfRequest, signal?: AbortSignal): Promise<PdfBinary> {
    validatePages(payload.pages)
    return requestBinary(`/api/pdfs/${encodeURIComponent(id)}/extract`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/pdf' },
      body: JSON.stringify(payload),
      signal,
    })
  },
}
