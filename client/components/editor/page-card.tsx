'use client'

import { memo } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { PageThumbnail } from '@/components/editor/page-thumbnail'
import { Checkbox } from '@/components/ui/checkbox'
import { cn } from '@/lib/utils'

export const PageCard = memo(function PageCard({
  pdf,
  documentId,
  pageNumber,
  position,
  onToggle,
}: {
  pdf: PDFDocumentProxy
  documentId: string
  pageNumber: number
  position: number | undefined
  onToggle: (page: number) => void
}) {
  const selected = position !== undefined
  const checkboxId = `page-${pageNumber}-checkbox`

  return (
    <li className="flex flex-col gap-2">
      <div
        onClick={() => onToggle(pageNumber)}
        className={cn(
          'group relative cursor-pointer overflow-hidden rounded-xl border bg-card transition-all duration-150',
          selected
            ? 'border-primary shadow-[0_0_0_2px_var(--color-primary)]'
            : 'border-border hover:-translate-y-0.5 hover:border-foreground/25 hover:shadow-md',
        )}
      >
        <PageThumbnail pdf={pdf} documentId={documentId} pageNumber={pageNumber} />
        <div
          className={cn(
            'pointer-events-none absolute inset-0 transition-colors',
            selected ? 'bg-primary/5' : 'group-hover:bg-foreground/[0.03]',
          )}
        />
        <div className="absolute top-2 left-2 rounded-md bg-card/95 p-1.5 shadow-sm" onClick={(e) => e.stopPropagation()}>
          <Checkbox
            id={checkboxId}
            checked={selected}
            onCheckedChange={() => onToggle(pageNumber)}
            aria-label={`Select page ${pageNumber}`}
            className="bg-card"
          />
        </div>
        {selected ? (
          <span
            className="absolute top-2 right-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-highlight px-1.5 font-mono text-xs font-semibold text-highlight-foreground shadow-sm"
            aria-label={`Position ${position} in new PDF`}
          >
            {position}
          </span>
        ) : null}
      </div>
      <label
        htmlFor={checkboxId}
        className={cn(
          'cursor-pointer text-center text-xs font-medium',
          selected ? 'text-primary' : 'text-muted-foreground',
        )}
      >
        Page {pageNumber}
      </label>
    </li>
  )
})
