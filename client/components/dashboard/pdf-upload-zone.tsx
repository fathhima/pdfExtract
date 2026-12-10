'use client'

import { useRef, useState } from 'react'
import useSWR from 'swr'
import { AlertCircle, CheckCircle2, FileText, Loader2, UploadCloud, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { usePdfUpload } from '@/hooks/use-pdf-upload'
import { formatBytes } from '@/lib/pdf/file-utils'
import { pdfService } from '@/services/pdf.service'
import { cn } from '@/lib/utils'

function FileSummary({ name, size }: { name: string; size: number }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
        <FileText className="size-5" aria-hidden="true" />
      </span>
      <div className="flex min-w-0 flex-col">
        <span className="truncate text-sm font-medium">{name}</span>
        <span className="text-xs text-muted-foreground">{formatBytes(size)}</span>
      </div>
    </div>
  )
}

export function PdfUploadZone() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragActive, setDragActive] = useState(false)
  const { data: config } = useSWR('pdf-config', pdfService.getConfig, { shouldRetryOnError: false })
  const { state, upload, cancel, reset, openLocalPreview } = usePdfUpload(config?.maxFileSize)
  const busy = state.status === 'uploading' || state.status === 'success'

  function handleFiles(files: FileList | null) {
    const file = files?.[0]
    if (file && !busy) void upload(file)
  }

  return (
    <section aria-labelledby="upload-heading" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="upload-heading" className="text-base font-semibold">
          Upload a PDF
        </h2>
        <p className="text-sm text-muted-foreground">
          {config ? `One file at a time, up to ${formatBytes(config.maxFileSize)}.` : 'One PDF file at a time.'}
        </p>
      </div>

      <div
        onDragEnter={(event) => {
          event.preventDefault()
          if (!busy) setDragActive(true)
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragActive(false)
        }}
        onDrop={(event) => {
          event.preventDefault()
          setDragActive(false)
          handleFiles(event.dataTransfer.files)
        }}
        className={cn(
          'flex flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed bg-card px-6 py-12 text-center transition-colors',
          dragActive ? 'border-primary bg-accent/60' : 'border-border',
          busy && 'pointer-events-none opacity-60',
        )}
      >
        <span
          className={cn(
            'flex size-12 items-center justify-center rounded-full transition-colors',
            dragActive ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
          )}
        >
          <UploadCloud className="size-6" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-1">
          <p className="font-medium">{dragActive ? 'Drop to upload' : 'Drag and drop your PDF here'}</p>
          <p className="text-sm text-muted-foreground">or</p>
        </div>
        <Button size="lg" className="h-10 px-4" onClick={() => inputRef.current?.click()} disabled={busy}>
          Browse files
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          tabIndex={-1}
          aria-label="Choose a PDF file"
          onChange={(event) => {
            handleFiles(event.target.files)
            event.target.value = ''
          }}
        />
      </div>

      <div aria-live="polite">
        {state.status === 'uploading' ? (
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
            <div className="flex items-center justify-between gap-3">
              <FileSummary name={state.file.name} size={state.file.size} />
              <Button variant="ghost" size="sm" onClick={cancel}>
                <X aria-hidden="true" />
                Cancel
              </Button>
            </div>
            <div className="flex items-center gap-3">
              <Progress value={state.progress} aria-label="Upload progress" className="flex-1" />
              <span className="w-10 text-right font-mono text-xs text-muted-foreground tabular-nums">
                {state.progress}%
              </span>
            </div>
          </div>
        ) : null}

        {state.status === 'success' ? (
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
            <FileSummary name={state.document.filename} size={state.document.size} />
            <p className="flex items-center gap-2 text-sm font-medium text-success">
              <CheckCircle2 className="size-4" aria-hidden="true" />
              Uploaded
              <Loader2 className="size-4 animate-spin text-muted-foreground" aria-hidden="true" />
              <span className="font-normal text-muted-foreground">Opening editor…</span>
            </p>
          </div>
        ) : null}

        {state.status === 'error' ? (
          <div role="alert" className="flex flex-col gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
              <div className="flex min-w-0 flex-col gap-1">
                <p className="text-sm font-medium text-destructive">Upload failed</p>
                <p className="text-sm leading-relaxed text-foreground">{state.message}</p>
                {state.file ? (
                  <p className="truncate text-xs text-muted-foreground">
                    {state.file.name} · {formatBytes(state.file.size)}
                  </p>
                ) : null}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {state.file && state.canPreviewLocally ? (
                <>
                  <Button size="sm" onClick={() => state.file && void upload(state.file)}>
                    Retry upload
                  </Button>
                  <Button size="sm" variant="outline" onClick={openLocalPreview}>
                    Preview locally
                  </Button>
                </>
              ) : null}
              <Button size="sm" variant="ghost" onClick={reset}>
                Dismiss
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  )
}
