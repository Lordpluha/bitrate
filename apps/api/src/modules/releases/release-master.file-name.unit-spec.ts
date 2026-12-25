import type { StorageService } from '@infra/storage/storage.types'
import { afterAll, afterEach, describe, expect, it, jest } from '@jest/globals'
import { mockDeep } from 'jest-mock-extended'
import { storeReleaseMaster } from './release-master'
import { createUploadDir, diskUpload } from './release-master.fixtures'

const upload = createUploadDir()

jest.mock('node:child_process', () => ({
  execFile: (_file: string, _args: string[], _options: object, callback: (error: Error) => void) =>
    callback(new Error('no ffprobe')),
}))
jest.mock('@modules/tracks/shared', () => ({
  getUploadTempDir: () => upload.dir,
  storeMaster: jest.fn(),
}))
jest.mock('./audio-waveform', () => ({ extractWaveform: async () => [] }))

/** Multer hands over UTF-8 names decoded as latin1. */
const asMulterName = (name: string) => Buffer.from(name, 'utf8').toString('latin1')

describe('storeReleaseMaster display file name', () => {
  const storage = mockDeep<StorageService>()

  afterEach(() => {
    jest.clearAllMocks()
  })

  afterAll(() => {
    upload.cleanup()
  })

  async function fileNameFor(originalname: string): Promise<string> {
    const file = diskUpload(upload.dir, { originalname })
    return (await storeReleaseMaster(storage, 'owner-1', file)).fileName
  }

  it.each([
    ['restores a non-ASCII name', asMulterName('Трек ü.wav'), 'Трек ü.wav'],
    ['replaces path separators', 'a/b\\c.wav', 'a_b_c.wav'],
    ['drops control characters', 'a\u0007b\nc.wav', 'abc.wav'],
    ['trims surrounding spaces', '  mix.wav  ', 'mix.wav'],
    ['falls back for an empty name', ' \u0001 ', 'audio'],
  ])('%s', async (_case, originalname, expected) => {
    await expect(fileNameFor(originalname)).resolves.toBe(expected)
  })

  it('caps the name at 255 characters', async () => {
    await expect(fileNameFor(`${'n'.repeat(300)}.wav`)).resolves.toBe('n'.repeat(255))
  })
})
