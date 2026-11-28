'use client'

import { AlertCircle, CheckCircle2, Download, FileOutput, Loader2 } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import type { GenerateState } from '@/hooks/use-generate-pdf'

export function GeneratePanel({
  state,
  selectedCount,
  onGenerate,
  isLocalPreview,
}: {
  state: GenerateState
  selectedCount: number
  onGenerate: () => void
  isLocalPreview: boolean
}) {
  const disabled = selectedCount === 0 || state.status === 'generating'

  return (
    <div className="flex flex-col gap-3 border-t border-border pt-4">
      <Button size="lg" className="h-11 w-full text-sm" onClick={onGenerate} disabled={disabled}>
        {state.status === 'generating' ? (
          <Loader2 className="animate-spin" aria-hidden="true" />
        ) : (
          <FileOutput aria-hidden="true" />
        )}
        {state.status === 'generating'
          ? 'Generating PDF…'
          : selectedCount === 0
            ? 'Generate PDF'
            : `Generate PDF · ${selectedCount} ${selectedCount === 1 ? 'page' : 'pages'}`}
      </Button>

      <div aria-live="polite">
        {state.status === 'idle' && selectedCount === 0 ? (
          <p className="text-center text-xs text-muted-foreground">Select at least one page to continue.</p>
        ) : null}

        {state.status === 'idle' && isLocalPreview && selectedCount > 0 ? (
          <p className="text-center text-xs leading-relaxed text-muted-foreground">
            Local preview: generation needs the PDF to be uploaded to the backend.
          </p>
        ) : null}

        {state.status === 'success' ? (
          <div className="flex flex-col gap-3 rounded-xl border border-success/30 bg-success/5 p-3">
            <p className="flex items-center gap-2 text-sm font-medium text-success">
              <CheckCircle2 className="size-4" aria-hidden="true" />
              Your {state.pageCount}-page PDF is ready
            </p>
            <a
              href={state.url}
              download={state.filename}
              className={buttonVariants({ variant: 'outline', size: 'lg', className: 'h-10 w-full' })}
            >
              <Download aria-hidden="true" />
              Download PDF
            </a>
            <p className="truncate text-center font-mono text-xs text-muted-foreground">{state.filename}</p>
          </div>
        ) : null}

        {state.status === 'error' ? (
          <div role="alert" className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3">
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
            <div className="flex flex-col gap-1">
              <p className="text-sm font-medium text-destructive">Generation failed</p>
              <p className="text-sm leading-relaxed">{state.message}</p>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
