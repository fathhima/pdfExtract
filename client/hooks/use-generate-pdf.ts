'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { extractedFilename } from '@/lib/pdf/file-utils'
import { getErrorMessage } from '@/services/api'
import { pdfService } from '@/services/pdf.service'

type InternalState =
  | { status: 'idle' }
  | { status: 'generating'; signature: string }
  | { status: 'success'; signature: string; url: string; filename: string; pageCount: number }
  | { status: 'error'; signature: string; message: string }

export type GenerateState =
  | { status: 'idle' }
  | { status: 'generating' }
  | { status: 'success'; url: string; filename: string; pageCount: number }
  | { status: 'error'; message: string }

/**
 * A result only applies to the exact page order it was generated from;
 * changing the selection returns the state to idle.
 */
export function useGeneratePdf(documentId: string, originalFilename: string, pages: number[]) {
  const [internal, setInternal] = useState<InternalState>({ status: 'idle' })
  const urlRef = useRef<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const signature = pages.join(',')

  const releaseUrl = useCallback(() => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    urlRef.current = null
  }, [])

  useEffect(
    () => () => {
      abortRef.current?.abort()
      releaseUrl()
    },
    [releaseUrl],
  )

  const generate = useCallback(async () => {
    if (pages.length === 0) return
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    const requestSignature = pages.join(',')
    setInternal({ status: 'generating', signature: requestSignature })

    try {
      const { blob, filename } = await pdfService.extract(
        documentId,
        { pages: [...pages] },
        controller.signal,
      )
      releaseUrl()
      const url = URL.createObjectURL(blob)
      urlRef.current = url
      setInternal({
        status: 'success',
        signature: requestSignature,
        url,
        filename: filename ?? extractedFilename(originalFilename),
        pageCount: pages.length,
      })
    } catch (error) {
      if (controller.signal.aborted) return
      setInternal({
        status: 'error',
        signature: requestSignature,
        message: getErrorMessage(error, 'Could not generate the PDF. Please try again.'),
      })
    }
  }, [documentId, originalFilename, pages, releaseUrl])

  let state: GenerateState
  if (internal.status === 'idle' || internal.signature !== signature) {
    state = { status: 'idle' }
  } else if (internal.status === 'success') {
    state = {
      status: 'success',
      url: internal.url,
      filename: internal.filename,
      pageCount: internal.pageCount,
    }
  } else if (internal.status === 'error') {
    state = { status: 'error', message: internal.message }
  } else {
    state = { status: 'generating' }
  }

  return { state, generate }
}
