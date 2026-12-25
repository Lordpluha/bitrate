import { randomUUID } from 'node:crypto'
import { rm, stat } from 'node:fs/promises'
import { extname, join } from 'node:path'
import type { StorageService } from '@infra/storage/storage.types'
import { downloadObjectToFile } from './audio-master'
import { getUploadTempDir } from './audio-scratch'
import { inspectAudioFile } from './track-media'

/**
 * Reads a stored master's audio metadata and byte size through a temporary local copy, which
 * is removed whatever happens.
 */
export async function probeStoredMaster(
  storage: StorageService,
  masterKey: string,
  sourceFileName: string,
) {
  const tempPath = join(getUploadTempDir(), `probe-${randomUUID()}${extname(sourceFileName)}`)
  try {
    await downloadObjectToFile(storage, masterKey, tempPath)
    const [metadata, { size }] = await Promise.all([inspectAudioFile(tempPath), stat(tempPath)])
    return { metadata, bytes: size }
  } finally {
    await rm(tempPath, { force: true })
  }
}
