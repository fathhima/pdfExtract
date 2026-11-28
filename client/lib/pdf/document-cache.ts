import type { PdfDocumentMeta, PdfDocumentSource } from '@/types/pdf'

interface CachedDocument {
  meta: PdfDocumentMeta
  file: Blob
  source: PdfDocumentSource
}

/**
 * Keeps the just-uploaded file in memory so the editor can render it immediately
 * instead of downloading the same bytes back from the backend.
 */
const cache = new Map<string, CachedDocument>()

const LOCAL_PREFIX = 'local-'

export const documentCache = {
  get: (id: string) => cache.get(id),
  set: (id: string, entry: CachedDocument) => void cache.set(id, entry),
  delete: (id: string) => void cache.delete(id),
}

export function createLocalDocumentId() {
  return `${LOCAL_PREFIX}${crypto.randomUUID()}`
}

export function isLocalDocumentId(id: string) {
  return id.startsWith(LOCAL_PREFIX)
}
