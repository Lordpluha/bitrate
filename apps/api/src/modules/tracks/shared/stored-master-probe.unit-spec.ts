import { access, writeFile } from 'node:fs/promises'
import type { StorageService } from '@infra/storage/storage.types'
import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { downloadObjectToFile } from './audio-master'
import { probeStoredMaster } from './stored-master-probe'
import { inspectAudioFile } from './track-media'

jest.mock('./audio-master', () => ({ downloadObjectToFile: jest.fn() }))
jest.mock('./track-media', () => ({ inspectAudioFile: jest.fn() }))
jest.mock('./audio-scratch', () => ({
  getUploadTempDir: () => jest.requireActual<typeof import('node:os')>('node:os').tmpdir(),
}))

const downloadMock = downloadObjectToFile as jest.MockedFunction<typeof downloadObjectToFile>
const inspectMock = inspectAudioFile as jest.MockedFunction<typeof inspectAudioFile>
const storage = {} as StorageService
const metadata = { bitrate: 320, codec: 'mp3', container: 'mpeg', duration: 200 }

describe('probeStoredMaster', () => {
  let tempPath: string

  beforeEach(() => {
    jest.clearAllMocks()
    downloadMock.mockImplementation((async (_storage: unknown, _key: string, path: string) => {
      tempPath = path
      await writeFile(path, 'x'.repeat(42))
    }) as never)
    inspectMock.mockResolvedValue(metadata as never)
  })

  it('reads the metadata and size from a temporary copy, then removes it', async () => {
    const result = await probeStoredMaster(storage, 'masters/source.flac', 'source.flac')

    expect(result).toEqual({ metadata, bytes: 42 })
    expect(downloadMock).toHaveBeenCalledWith(storage, 'masters/source.flac', tempPath)
    expect(tempPath).toMatch(/probe-[0-9a-f-]{36}\.flac$/)
    await expect(access(tempPath)).rejects.toThrow()
  })

  it('removes the temporary copy when the file cannot be read as audio', async () => {
    inspectMock.mockRejectedValue(new Error('not audio'))

    await expect(probeStoredMaster(storage, 'masters/source.mp3', 'source.mp3')).rejects.toThrow(
      'not audio',
    )
    await expect(access(tempPath)).rejects.toThrow()
  })
})
