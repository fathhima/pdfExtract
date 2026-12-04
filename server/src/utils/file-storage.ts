import { mkdir, rename, unlink } from 'node:fs/promises'
import { dirname, isAbsolute, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomUUID } from 'node:crypto'
import { env } from '../config/env.js'

const serverDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const uploadDirectory = resolve(serverDirectory, env.UPLOAD_DIR)
const storageKeyPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.pdf$/i

function assertPathIsInsideUploadDirectory(filePath: string) {
  const pathFromUploadDirectory = relative(uploadDirectory, filePath)
  if (
    pathFromUploadDirectory.length === 0 ||
    pathFromUploadDirectory.startsWith('..') ||
    isAbsolute(pathFromUploadDirectory)
  ) {
    throw new Error('Storage path must be inside the upload directory.')
  }
}

function assertStorageKey(storageKey: string) {
  if (!storageKeyPattern.test(storageKey)) {
    throw new Error('Invalid storage key.')
  }
}

/** Creates the upload directory when the server starts or before a write. */
export async function ensureUploadDirectory() {
  await mkdir(uploadDirectory, { recursive: true })
}

/** Generates the only filename format that may be stored on disk. */
export function createStorageKey() {
  return `${randomUUID()}.pdf`
}

/** Returns an unused temporary path; it does not create the file. */
export function createTemporaryPath() {
  const temporaryPath = resolve(uploadDirectory, `${randomUUID()}.part`)
  assertPathIsInsideUploadDirectory(temporaryPath)
  return temporaryPath
}

/** Resolves a generated key to a final location, never a user-supplied filename. */
export function finalPathFor(storageKey: string) {
  assertStorageKey(storageKey)
  const finalPath = resolve(uploadDirectory, storageKey)
  assertPathIsInsideUploadDirectory(finalPath)
  return finalPath
}

/** Atomically promotes a completed temporary upload to its generated final name. */
export async function moveTemporaryFile(temporaryPath: string, storageKey: string) {
  assertPathIsInsideUploadDirectory(temporaryPath)
  await rename(temporaryPath, finalPathFor(storageKey))
}

/** Removes a temporary or final file, while treating an already-removed file as success. */
export async function deleteFileIfPresent(filePath: string) {
  assertPathIsInsideUploadDirectory(filePath)
  try {
    await unlink(filePath)
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code
    if (code !== 'ENOENT') throw error
  }
}
