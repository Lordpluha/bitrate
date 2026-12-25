import { access, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { BadRequestException, Logger } from '@nestjs/common'
import { parseFile } from 'music-metadata'
import { getUploadTempDir } from './audio-scratch'
import { cleanupUploadedAudio, inspectAudioFile } from './track-media'

jest.mock('music-metadata', () => ({ parseFile: jest.fn() }))
jest.mock('./audio-scratch', () => ({ getUploadTempDir: jest.fn() }))

type ParsedAudio = Awaited<ReturnType<typeof parseFile>>
type ParsedFormat = Partial<ParsedAudio['format']>

const parseFileMock = jest.mocked(parseFile)
const uploadDirMock = jest.mocked(getUploadTempDir)

function parsesAs(format: ParsedFormat) {
  parseFileMock.mockResolvedValueOnce({ format } as unknown as ParsedAudio)
}

afterEach(() => {
  jest.restoreAllMocks()
  parseFileMock.mockReset()
  uploadDirMock.mockReset()
})

describe('inspectAudioFile', () => {
  it('reports the codec and a lower-cased container', async () => {
    parsesAs({ bitrate: 320_000, duration: 61.6, codec: 'MPEG 1 Layer 3', container: 'MPEG' })

    await expect(inspectAudioFile('/upload.mp3')).resolves.toEqual({
      bitrate: 320,
      duration: 62,
      codec: 'MPEG 1 Layer 3',
      container: 'mpeg',
    })
  })

  it('reports null for a codec and container the file does not declare', async () => {
    parsesAs({ bitrate: 128_000, duration: 10 })

    const metadata = await inspectAudioFile('/upload.mp3')

    expect(metadata.codec).toBeNull()
    expect(metadata.container).toBeNull()
  })

  it('rejects a file that cannot be parsed as audio and logs why', async () => {
    const warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined)
    parseFileMock.mockRejectedValueOnce(new Error('not audio'))

    await expect(inspectAudioFile('/upload.bin')).rejects.toBeInstanceOf(BadRequestException)
    expect(warn).toHaveBeenCalledTimes(1)
  })
})

describe('cleanupUploadedAudio', () => {
  let dir: string
  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'track-media-spec-'))
    uploadDirMock.mockReturnValue(dir)
  })
  afterEach(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  it('removes the uploaded audio from the private upload directory', async () => {
    await writeFile(join(dir, 'abc.mp3'), 'x')

    await cleanupUploadedAudio({ filename: 'abc.mp3' } as Express.Multer.File)

    await expect(access(join(dir, 'abc.mp3'))).rejects.toThrow()
  })

  it('does nothing when no audio file was uploaded', async () => {
    await expect(cleanupUploadedAudio(undefined)).resolves.toBeUndefined()
    expect(uploadDirMock).not.toHaveBeenCalled()
  })
})
