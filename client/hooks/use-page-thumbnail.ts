'use client'

import useSWRImmutable from 'swr/immutable'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { renderPageThumbnail } from '@/lib/pdf/pdfjs'

/** SWR caches each rendered page, so the grid, the selected list and the drag overlay share one render. */
export function usePageThumbnail(
  pdf: PDFDocumentProxy,
  documentId: string,
  pageNumber: number,
  enabled = true,
) {
  return useSWRImmutable(
    enabled ? ['pdf-thumbnail', documentId, pageNumber] : null,
    () => renderPageThumbnail(pdf, pageNumber),
    { shouldRetryOnError: false },
  )
}
