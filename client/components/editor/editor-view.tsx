'use client'

import Link from 'next/link'
import { AlertCircle, Loader2 } from 'lucide-react'
import { ProtectedView } from '@/components/auth/protected-view'
import { EditorHeader } from '@/components/editor/editor-header'
import { GeneratePanel } from '@/components/editor/generate-panel'
import { PageGrid } from '@/components/editor/page-grid'
import { SelectedPages } from '@/components/editor/selected-pages'
import { buttonVariants } from '@/components/ui/button'
import { useGeneratePdf } from '@/hooks/use-generate-pdf'
import { type PdfDocumentData, usePdfDocument } from '@/hooks/use-pdf-document'
import { usePageSelection } from '@/hooks/use-page-selection'
import { getErrorMessage } from '@/services/api'

function EditorWorkspace({ documentId, data }: { documentId: string; data: PdfDocumentData }) {
  const { pdf, meta, source } = data
  const selection = usePageSelection()
  const { state, generate } = useGeneratePdf(documentId, meta.filename, selection.selectedPages)

  return (
    <>
      <EditorHeader filename={meta.filename} pageCount={meta.pageCount} size={meta.size} source={source} />
      <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-6 sm:px-6 lg:grid-cols-[1fr_340px]">
        <PageGrid
          pdf={pdf}
          documentId={documentId}
          pageCount={meta.pageCount}
          selectedCount={selection.selectedPages.length}
          positionOf={selection.positionOf}
          onToggle={selection.toggle}
          onSelectAll={() => selection.selectAll(meta.pageCount)}
          onClear={selection.clear}
        />
        <aside className="lg:sticky lg:top-20 lg:self-start">
          <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
            <SelectedPages
              pdf={pdf}
              documentId={documentId}
              selectedPages={selection.selectedPages}
              onMove={selection.move}
              onRemove={selection.remove}
            />
            <GeneratePanel
              state={state}
              selectedCount={selection.selectedPages.length}
              onGenerate={generate}
              isLocalPreview={source === 'local'}
            />
          </div>
        </aside>
      </div>
    </>
  )
}

function EditorContent({ documentId }: { documentId: string }) {
  const { data, error, isLoading } = usePdfDocument(documentId)

  if (error) {
    return (
      <>
        <EditorHeader />
        <div className="flex flex-1 items-center justify-center px-4 py-24">
          <div role="alert" className="flex max-w-sm flex-col items-center gap-4 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <AlertCircle className="size-5" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-1.5">
              <h2 className="text-lg font-semibold">Could not open this PDF</h2>
              <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
                {getErrorMessage(error)}
              </p>
            </div>
            <Link href="/dashboard" className={buttonVariants({ size: 'lg', className: 'h-10 px-4' })}>
              Back to dashboard
            </Link>
          </div>
        </div>
      </>
    )
  }

  if (isLoading || !data) {
    return (
      <>
        <EditorHeader />
        <div role="status" className="flex flex-1 items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          Loading pages…
        </div>
      </>
    )
  }

  return <EditorWorkspace documentId={documentId} data={data} />
}

export function EditorView({ documentId }: { documentId: string }) {
  return (
    <ProtectedView callbackUrl={`/editor/${encodeURIComponent(documentId)}`}>
      <EditorContent key={documentId} documentId={documentId} />
    </ProtectedView>
  )
}
