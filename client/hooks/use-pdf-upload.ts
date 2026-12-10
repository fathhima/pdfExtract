'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createLocalDocumentId, documentCache } from '@/lib/pdf/document-cache'
import { validatePdfFile } from '@/lib/pdf/file-utils'
import { ApiError, getErrorMessage } from '@/services/api'
import { pdfService } from '@/services/pdf.service'
import type { PdfDocumentMeta } from '@/types/pdf'

export type UploadState =
  | { status: 'idle' }
  | { status: 'uploading'; file: File; progress: number }
  | { status: 'success'; file: File; document: PdfDocumentMeta }
  | { status: 'error'; file: File | null; message: string; canPreviewLocally: boolean }

export function usePdfUpload(maxFileSize?: number) {
  const router = useRouter()
  const [state, setState] = useState<UploadState>({ status: 'idle' })
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => () => abortRef.current?.abort(), [])

  const upload = useCallback(
    async (file: File) => {
      const validationError = validatePdfFile(file, maxFileSize)
      if (validationError) {
        setState({ status: 'error', file, message: validationError, canPreviewLocally: false })
        return
      }

      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller
      setState({ status: 'uploading', file, progress: 0 })

      try {
        const document = await pdfService.upload(file, {
          signal: controller.signal,
          onProgress: (progress) =>
            setState((current) =>
              current.status === 'uploading' ? { ...current, progress } : current,
            ),
        })
        documentCache.set(document.id, { meta: document, file, source: 'remote' })
        setState({ status: 'success', file, document })
        router.push(`/editor/${encodeURIComponent(document.id)}`)
      } catch (error) {
        if (error instanceof ApiError && error.code === 'ABORTED') {
          setState({ status: 'idle' })
          return
        }
        const recoverable =
          error instanceof ApiError &&
          (error.code === 'NETWORK_ERROR' || error.code === 'API_NOT_CONFIGURED')
        setState({
          status: 'error',
          file,
          message: getErrorMessage(error, 'Upload failed. Please try again.'),
          canPreviewLocally: recoverable,
        })
      } finally {
        if (abortRef.current === controller) abortRef.current = null
      }
    },
    [router, maxFileSize],
  )

  const cancel = useCallback(() => abortRef.current?.abort(), [])
  const reset = useCallback(() => setState({ status: 'idle' }), [])

  const openLocalPreview = useCallback(() => {
    if (state.status !== 'error' || !state.file) return
    const id = createLocalDocumentId()
    documentCache.set(id, {
      meta: { id, filename: state.file.name, size: state.file.size, mimeType: state.file.type },
      file: state.file,
      source: 'local',
    })
    router.push(`/editor/${id}`)
  }, [router, state])

  return { state, upload, cancel, reset, openLocalPreview }
}
