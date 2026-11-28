export interface PdfDocumentMeta {
  id: string
  filename: string
  size: number
  pageCount?: number
  mimeType?: string
  createdAt?: string
}

export type UploadPdfResponse = PdfDocumentMeta

/** Page numbers are 1-based and sent in the exact order they should appear in the output. */
export interface ExtractPdfRequest {
  pages: number[]
}

export interface PdfBinary {
  blob: Blob
  filename: string | null
}

export type PdfDocumentSource = 'remote' | 'local'

export interface LoadedPdfDocument {
  meta: PdfDocumentMeta & { pageCount: number }
  source: PdfDocumentSource
}

export interface UploadOptions {
  onProgress?: (percent: number) => void
  signal?: AbortSignal
}
