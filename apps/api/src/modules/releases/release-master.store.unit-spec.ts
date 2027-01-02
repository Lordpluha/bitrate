import { createHash } from 'node:crypto'
import { existsSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import type { StorageService } from '@infra/storage/storage.types'
import { afterAll, afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { storeMaster } from '@modules/tracks/shared'
import { BadRequestException } from '@nestjs/common'
import { mockDeep } from 'jest-mock-extended'
import { extractWaveform } from './audio-waveform'
import { RELEASE_ERRORS } from './errors'
import { storeReleaseMaster } from './release-master'
import { createUploadDir, diskUpload } from './release-master.fixtures'
import { readEmbeddedGenres } from './release-master-tags'

type ExecFileCallback = (error: Error | null, result?: { stdout: string; stderr: string }) => void
type ExecFileMock = (
  file: string,
  args: string[],
  options: object,
  callback: ExecFileCallback,
) => void

const execFileMock = jest.fn<ExecFileMock>()
const upload = createUploadDir()

jest.mock('node:child_process', () => ({
  execFile: (...args: Parameters<ExecFileMock>) => execFileMock(...args),
}))
jest.mock('@modules/tracks/shared', () => ({
  getUploadTempDir: () => upload.dir,
  storeMaster: jest.fn(),
}))
jest.mock('./audio-waveform', () => ({ extractWaveform: jest.fn() }))
jest.mock('./release-master-tags', () => ({ readEmbeddedGenres: jest.fn() }))

const storeMasterMock = jest.mocked(storeMaster)
const waveformMock = jest.mocked(extractWaveform)
const embeddedGenresMock = jest.mocked(readEmbeddedGenres)

function probeReturns(stdout: string) {
  execFileMock.mockImplementation((_file, _args, _options, callback) => {
    callback(null, { stdout, stderr: '' })
  })
}

describe('storeReleaseMaster', () => {
  const storage = mockDeep<StorageService>()

  beforeEach(() => {
    probeReturns('12.6\n')
    waveformMock.mockResolvedValue([0.5, 1])
    embeddedGenresMock.mockResolvedValue(['House'])
  })

  afterEach(() => {
    jest.resetAllMocks()
  })

  afterAll(() => {
    upload.cleanup()
  })

  it('requires a file', async () => {
    const store = storeReleaseMaster(storage, 'owner-1', undefined)

    await expect(store).rejects.toBeInstanceOf(BadRequestException)
    await expect(store).rejects.toThrow(RELEASE_ERRORS.AUDIO_FILE_REQUIRED)
  })

  it('rejects an unsupported type and still removes the upload', async () => {
    const file = diskUpload(upload.dir, { mimetype: 'audio/aac', filename: 'bad.aac' })

    const store = storeReleaseMaster(storage, 'owner-1', file)

    await expect(store).rejects.toThrow(RELEASE_ERRORS.AUDIO_TYPE_INVALID)
    expect(storeMasterMock).not.toHaveBeenCalled()
    expect(existsSync(join(upload.dir, 'bad.aac'))).toBe(false)
  })

  it('reports the type error even when the upload is already gone', async () => {
    const file = diskUpload(upload.dir, { mimetype: 'audio/aac', filename: 'gone.aac' })
    rmSync(join(upload.dir, 'gone.aac'))

    await expect(storeReleaseMaster(storage, 'owner-1', file)).rejects.toThrow(
      RELEASE_ERRORS.AUDIO_TYPE_INVALID,
    )
  })

  it('stores the upload under an owner key and describes the master', async () => {
    const file = diskUpload(upload.dir, { filename: 'good.wav' })

    const master = await storeReleaseMaster(storage, 'owner-1', file)

    expect(master).toEqual({
      key: expect.stringMatching(/^release-masters\/owner-1\/[0-9a-f-]{36}\.wav$/),
      fileName: 'track.wav',
      contentType: 'audio/wav',
      sizeBytes: 3,
      sha256: createHash('sha256').update('abc').digest('hex'),
      duration: 13,
      waveform: [0.5, 1],
      embeddedGenres: ['House'],
    })
    const path = join(upload.dir, 'good.wav')
    expect(storeMasterMock).toHaveBeenCalledWith({
      storage,
      key: master.key,
      filePath: path,
      contentType: 'audio/wav',
    })
    expect(waveformMock).toHaveBeenCalledWith(path)
    expect(embeddedGenresMock).toHaveBeenCalledWith(path)
    expect(execFileMock).toHaveBeenCalledWith(
      'ffprobe',
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', path],
      { timeout: 30_000 },
      expect.any(Function),
    )
    expect(existsSync(path)).toBe(false)
  })

  it('removes the upload when storing fails', async () => {
    storeMasterMock.mockRejectedValue(new Error('storage down'))
    const file = diskUpload(upload.dir, { filename: 'fail.wav' })

    await expect(storeReleaseMaster(storage, 'owner-1', file)).rejects.toThrow('storage down')
    expect(existsSync(join(upload.dir, 'fail.wav'))).toBe(false)
  })

  it.each([
    ['zero seconds', '0\n', 0],
    ['an unknown duration', 'N/A\n', null],
    ['an infinite duration', 'Infinity\n', null],
    ['a negative duration', '-1\n', null],
  ])('keeps %s as %p', async (_case, stdout, duration) => {
    probeReturns(stdout)
    const file = diskUpload(upload.dir, { filename: 'probe.wav' })

    await expect(storeReleaseMaster(storage, 'owner-1', file)).resolves.toMatchObject({ duration })
  })

  it('leaves the duration unknown when ffprobe fails', async () => {
    execFileMock.mockImplementation((_file, _args, _options, callback) => {
      callback(new Error('spawn ffprobe ENOENT'))
    })
    const file = diskUpload(upload.dir, { filename: 'noprobe.wav' })

    await expect(storeReleaseMaster(storage, 'owner-1', file)).resolves.toMatchObject({
      duration: null,
    })
  })
})
