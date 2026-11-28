'use client'

import useSWR from 'swr'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { documentCache, isLocalDocumentId } from '@/lib/pdf/document-cache'
import { loadPdfDocument } from '@/lib/pdf/pdfjs'
import { ApiError } from '@/services/api'
import { pdfService } from '@/services/pdf.service'
import type { LoadedPdfDocument, PdfDocumentMeta, PdfDocumentSource } from '@/types/pdf'

export interface PdfDocumentData extends LoadedPdfDocument {
  pdf: PDFDocumentProxy
}

async function fetchPdfDocument(id: string): Promise<PdfDocumentData> {
  let file: Blob
  let meta: PdfDocumentMeta
  let source: PdfDocumentSource

  const cached = documentCache.get(id)
  if (cached) {
    ;({ file, meta, source } = cached)
  } else if (isLocalDocumentId(id)) {
    throw new ApiError(
      'This local preview is no longer available. Upload the file again to continue.',
      404,
      'LOCAL_PREVIEW_EXPIRED',
    )
  } else {
    const binary = await pdfService.getFile(id)
    file = binary.blob
    meta = { id, filename: binary.filename ?? 'document.pdf', size: binary.blob.size }
    source = 'remote'
    documentCache.set(id, { meta, file, source })
  }

  let pdf: PDFDocumentProxy
  try {
    pdf = await loadPdfDocument(await file.arrayBuffer())
  } catch {
    throw new ApiError(
      'This PDF could not be opened. It may be corrupted or password protected.',
      422,
      'INVALID_PDF',
    )
  }

  return { pdf, source, meta: { ...meta, pageCount: pdf.numPages } }
}

export function usePdfDocument(id: string) {
  return useSWR(['pdf-document', id], ([, documentId]) => fetchPdfDocument(documentId), {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    revalidateIfStale: false,
    shouldRetryOnError: false,
  })
}
