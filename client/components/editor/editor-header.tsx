import Link from 'next/link'
import { ArrowLeft, CloudCheck, HardDrive, Loader2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { formatBytes } from '@/lib/pdf/file-utils'
import type { PdfDocumentSource } from '@/types/pdf'

export function EditorHeader({
  filename,
  pageCount,
  size,
  source,
}: {
  filename?: string
  pageCount?: number
  size?: number
  source?: PdfDocumentSource
}) {
  return (
    <div className="border-b border-border bg-card">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:gap-4 sm:px-6">
        <Link
          href="/dashboard"
          className={buttonVariants({ variant: 'ghost', size: 'sm', className: 'w-fit -ml-2' })}
        >
          <ArrowLeft aria-hidden="true" />
          Dashboard
        </Link>
        <span className="hidden h-6 w-px bg-border sm:block" aria-hidden="true" />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
          <h1 className="truncate text-base font-semibold" title={filename}>
            {filename ?? 'Loading document…'}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            {pageCount !== undefined ? (
              <span className="font-mono">
                {pageCount} {pageCount === 1 ? 'page' : 'pages'}
              </span>
            ) : null}
            {size ? <span className="font-mono">· {formatBytes(size)}</span> : null}
            {source === 'remote' ? (
              <Badge variant="secondary" className="gap-1 text-success">
                <CloudCheck aria-hidden="true" />
                Uploaded
              </Badge>
            ) : source === 'local' ? (
              <Badge variant="outline" className="gap-1">
                <HardDrive aria-hidden="true" />
                Local preview · not uploaded
              </Badge>
            ) : (
              <Badge variant="outline" className="gap-1">
                <Loader2 className="animate-spin" aria-hidden="true" />
                Loading
              </Badge>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
