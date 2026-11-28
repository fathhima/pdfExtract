export const MAX_PDF_SIZE_BYTES = 50 * 1024 * 1024

export function validatePdfFile(file: File): string | null {
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
  if (!isPdf) return 'Only PDF files are supported.'
  if (file.size === 0) return 'This file is empty.'
  if (file.size > MAX_PDF_SIZE_BYTES) {
    return `This file is larger than ${formatBytes(MAX_PDF_SIZE_BYTES)}.`
  }
  return null
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB']
  let value = bytes / 1024
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit++
  }
  return `${value.toFixed(value < 10 ? 1 : 0)} ${units[unit]}`
}

export function extractedFilename(original: string) {
  const base = original.replace(/\.pdf$/i, '') || 'document'
  return `${base}-extracted.pdf`
}
