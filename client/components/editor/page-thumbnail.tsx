'use client'

import type { PDFDocumentProxy } from 'pdfjs-dist'
import { ImageOff } from 'lucide-react'
import { useInView } from '@/hooks/use-in-view'
import { usePageThumbnail } from '@/hooks/use-page-thumbnail'
import { cn } from '@/lib/utils'

export function PageThumbnail({
  pdf,
  documentId,
  pageNumber,
  className,
}: {
  pdf: PDFDocumentProxy
  documentId: string
  pageNumber: number
  className?: string
}) {
  const { ref, inView } = useInView<HTMLDivElement>()
  const { data: src, error } = usePageThumbnail(pdf, documentId, pageNumber, inView)

  return (
    <div
      ref={ref}
      className={cn('relative aspect-[3/4] w-full overflow-hidden bg-card', className)}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- blob URL rendered client-side by PDF.js
        <img
          src={src}
          alt={`Preview of page ${pageNumber}`}
          draggable={false}
          className="size-full object-contain"
        />
      ) : error ? (
        <div className="flex size-full flex-col items-center justify-center gap-1 text-muted-foreground">
          <ImageOff className="size-5" aria-hidden="true" />
          <span className="text-xs">Preview unavailable</span>
        </div>
      ) : (
        <div className="size-full animate-pulse bg-muted" aria-label={`Loading page ${pageNumber}`} />
      )}
    </div>
  )
}
