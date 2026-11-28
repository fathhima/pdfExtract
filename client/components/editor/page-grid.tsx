'use client'

import type { PDFDocumentProxy } from 'pdfjs-dist'
import { CheckSquare, Square } from 'lucide-react'
import { PageCard } from '@/components/editor/page-card'
import { Button } from '@/components/ui/button'

export function PageGrid({
  pdf,
  documentId,
  pageCount,
  selectedCount,
  positionOf,
  onToggle,
  onSelectAll,
  onClear,
}: {
  pdf: PDFDocumentProxy
  documentId: string
  pageCount: number
  selectedCount: number
  positionOf: (page: number) => number | undefined
  onToggle: (page: number) => void
  onSelectAll: () => void
  onClear: () => void
}) {
  const pages = Array.from({ length: pageCount }, (_, i) => i + 1)

  return (
    <section aria-labelledby="pages-heading" className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-2">
          <h2 id="pages-heading" className="text-base font-semibold">
            All pages
          </h2>
          <span className="text-sm text-muted-foreground" aria-live="polite">
            {selectedCount} of {pageCount} selected
          </span>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onSelectAll}
            disabled={selectedCount === pageCount}
          >
            <CheckSquare aria-hidden="true" />
            Select all
          </Button>
          <Button variant="outline" size="sm" onClick={onClear} disabled={selectedCount === 0}>
            <Square aria-hidden="true" />
            Deselect all
          </Button>
        </div>
      </div>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
        {pages.map((page) => (
          <PageCard
            key={page}
            pdf={pdf}
            documentId={documentId}
            pageNumber={page}
            position={positionOf(page)}
            onToggle={onToggle}
          />
        ))}
      </ul>
    </section>
  )
}
