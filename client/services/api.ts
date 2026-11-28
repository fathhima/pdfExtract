import type { PdfBinary, UploadOptions } from '@/types/pdf'

export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? '').replace(/\/+$/, '')
export const isApiConfigured = API_BASE_URL.length > 0

export type ApiErrorCode =
  | 'API_NOT_CONFIGURED'
  | 'NETWORK_ERROR'
  | 'ABORTED'
  | 'HTTP_ERROR'
  | (string & {})

export class ApiError extends Error {
  readonly status: number
  readonly code: ApiErrorCode
  readonly details?: unknown

  constructor(message: string, status: number, code: ApiErrorCode = 'HTTP_ERROR', details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export function getErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.') {
  if (error instanceof ApiError || error instanceof Error) return error.message || fallback
  return fallback
}

function buildUrl(path: string) {
  if (!isApiConfigured) {
    throw new ApiError(
      'The backend is not configured. Set NEXT_PUBLIC_API_URL to your Fastify server URL.',
      0,
      'API_NOT_CONFIGURED',
    )
  }
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`
}

function isAbortError(error: unknown) {
  return error instanceof DOMException && error.name === 'AbortError'
}

function errorFromBody(status: number, body: unknown, fallback: string) {
  if (body && typeof body === 'object') {
    const record = body as Record<string, unknown>
    const message =
      (typeof record.message === 'string' && record.message) ||
      (typeof record.error === 'string' && record.error) ||
      fallback
    const code = typeof record.code === 'string' ? record.code : 'HTTP_ERROR'
    return new ApiError(message, status, code, record.details ?? record.issues)
  }
  return new ApiError(fallback, status)
}

async function parseErrorResponse(response: Response) {
  const fallback = `Request failed (${response.status}${response.statusText ? ` ${response.statusText}` : ''})`
  try {
    const contentType = response.headers.get('content-type') ?? ''
    if (contentType.includes('application/json')) {
      return errorFromBody(response.status, await response.json(), fallback)
    }
    const text = await response.text()
    return new ApiError(text ? text.slice(0, 300) : fallback, response.status)
  } catch {
    return new ApiError(fallback, response.status)
  }
}

async function request(path: string, init: RequestInit = {}) {
  let response: Response
  try {
    response = await fetch(buildUrl(path), { credentials: 'include', ...init })
  } catch (error) {
    if (error instanceof ApiError) throw error
    if (isAbortError(error)) throw new ApiError('The request was cancelled.', 0, 'ABORTED')
    throw new ApiError(
      'Unable to reach the server. Check your connection and try again.',
      0,
      'NETWORK_ERROR',
    )
  }
  if (!response.ok) throw await parseErrorResponse(response)
  return response
}

export async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await request(path, {
    ...init,
    headers: { Accept: 'application/json', ...init.headers },
  })
  return (await response.json()) as T
}

export function parseContentDispositionFilename(header: string | null) {
  if (!header) return null
  const encoded = /filename\*=(?:UTF-8'')?([^;]+)/i.exec(header)
  if (encoded) {
    try {
      return decodeURIComponent(encoded[1].trim().replace(/^"|"$/g, ''))
    } catch {
      /* fall through to the plain filename parameter */
    }
  }
  const plain = /filename="?([^";]+)"?/i.exec(header)
  return plain ? plain[1].trim() : null
}

export async function requestBinary(path: string, init: RequestInit = {}): Promise<PdfBinary> {
  const response = await request(path, init)
  return {
    blob: await response.blob(),
    filename: parseContentDispositionFilename(response.headers.get('content-disposition')),
  }
}

/** Uses XMLHttpRequest because fetch cannot report upload progress. */
export function uploadMultipart<T>(
  path: string,
  formData: FormData,
  { onProgress, signal }: UploadOptions = {},
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let url: string
    try {
      url = buildUrl(path)
    } catch (error) {
      reject(error)
      return
    }

    const xhr = new XMLHttpRequest()
    xhr.open('POST', url)
    xhr.withCredentials = true
    xhr.setRequestHeader('Accept', 'application/json')

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(Math.round((event.loaded / event.total) * 100))
    }

    xhr.onload = () => {
      let body: unknown = null
      try {
        body = xhr.responseText ? JSON.parse(xhr.responseText) : null
      } catch {
        body = xhr.responseText
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(100)
        resolve(body as T)
      } else {
        reject(errorFromBody(xhr.status, body, `Upload failed (${xhr.status})`))
      }
    }
    xhr.onerror = () =>
      reject(
        new ApiError(
          'Unable to reach the server. Check your connection and try again.',
          0,
          'NETWORK_ERROR',
        ),
      )
    xhr.onabort = () => reject(new ApiError('The upload was cancelled.', 0, 'ABORTED'))

    if (signal) {
      if (signal.aborted) {
        xhr.abort()
        return
      }
      signal.addEventListener('abort', () => xhr.abort(), { once: true })
    }

    xhr.send(formData)
  })
}
