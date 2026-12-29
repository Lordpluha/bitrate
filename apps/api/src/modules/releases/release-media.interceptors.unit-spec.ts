import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { getUploadTempDir } from '@modules/tracks/shared'
import { BadRequestException } from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { type DiskStorageOptions, diskStorage, memoryStorage } from 'multer'
import { RELEASE_ERRORS } from './errors'
import {
  MAX_RELEASE_COVER_BYTES,
  RELEASE_AUDIO_EXTENSION_BY_MIME,
  ReleaseAudioInterceptor,
  ReleaseCoverInterceptor,
} from './release-media.interceptors'

jest.mock('@nestjs/platform-express', () => ({
  FileInterceptor: jest.fn(() => class MockFileInterceptor {}),
}))
jest.mock('multer', () => ({
  memoryStorage: jest.fn(() => ({ kind: 'memory' })),
  diskStorage: jest.fn(() => ({ kind: 'disk' })),
}))
jest.mock('@modules/tracks/shared', () => ({ getUploadTempDir: jest.fn() }))

type MulterOptions = NonNullable<Parameters<typeof FileInterceptor>[1]>
type FileFilter = NonNullable<MulterOptions['fileFilter']>
type FilterFile = Parameters<FileFilter>[1]
type Destination = Exclude<NonNullable<DiskStorageOptions['destination']>, string>
type Filename = NonNullable<DiskStorageOptions['filename']>
type StorageRequest = Parameters<Filename>[0]
type StorageFile = Parameters<Filename>[1]

const UUID_PATTERN = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'

function firstCall<T>(calls: T[]): T {
  const call = calls[0]
  if (!call) throw new Error('callback was not called')
  return call
}

function lastInterceptorOptions(field: string): MulterOptions {
  const call = jest.mocked(FileInterceptor).mock.calls.at(-1)
  expect(call?.[0]).toBe(field)
  const options = call?.[1]
  if (!options) throw new Error('FileInterceptor was called without options')
  return options
}

function runFilter(options: MulterOptions, mimetype: string) {
  const filter = options.fileFilter
  if (!filter) throw new Error('fileFilter is missing')
  const cb = jest.fn<Parameters<FileFilter>[2]>()
  filter({}, { mimetype } as FilterFile, cb)
  expect(cb).toHaveBeenCalledTimes(1)
  return firstCall(cb.mock.calls)
}

function diskOptions(): DiskStorageOptions {
  ReleaseAudioInterceptor()
  const options = jest.mocked(diskStorage).mock.calls.at(-1)?.[0]
  if (!options) throw new Error('diskStorage was not called')
  return options
}

function storageFile(mimetype: string): StorageFile {
  return { mimetype } as StorageFile
}

function runFilename(mimetype: string): string {
  const filename = diskOptions().filename
  if (!filename) throw new Error('filename is missing')
  const cb = jest.fn<Parameters<Filename>[2]>()
  filename({} as StorageRequest, storageFile(mimetype), cb)
  expect(cb).toHaveBeenCalledTimes(1)
  const [error, name] = firstCall(cb.mock.calls)
  expect(error).toBeNull()
  return name
}

function runDestination() {
  const destination = diskOptions().destination
  if (typeof destination !== 'function') throw new Error('destination is not a function')
  const cb = jest.fn<Parameters<Destination>[2]>()
  destination({} as StorageRequest, storageFile('audio/wav'), cb)
  expect(cb).toHaveBeenCalledTimes(1)
  return firstCall(cb.mock.calls)
}

beforeEach(() => {
  jest.clearAllMocks()
})

describe('ReleaseCoverInterceptor', () => {
  it('limits the cover to one in-memory file of at most 20 MiB', () => {
    ReleaseCoverInterceptor()
    const options = lastInterceptorOptions('cover')

    expect(MAX_RELEASE_COVER_BYTES).toBe(20_971_520)
    expect(options.limits).toEqual({ fileSize: 20_971_520, files: 1 })
    expect(options.storage).toBe(jest.mocked(memoryStorage).mock.results.at(-1)?.value)
    expect(options.storage).toEqual({ kind: 'memory' })
  })

  it.each(['image/jpeg', 'image/png', 'image/webp'])('accepts %s artwork', (mimetype) => {
    ReleaseCoverInterceptor()
    expect(runFilter(lastInterceptorOptions('cover'), mimetype)).toEqual([null, true])
  })

  it.each(['image/gif', 'audio/wav', ''])('rejects %p artwork with a 400', (mimetype) => {
    ReleaseCoverInterceptor()
    const [error, accepted] = runFilter(lastInterceptorOptions('cover'), mimetype)

    expect(accepted).toBe(false)
    expect(error).toBeInstanceOf(BadRequestException)
    expect(error?.message).toBe(RELEASE_ERRORS.COVER_TYPE_INVALID)
  })
})

describe('ReleaseAudioInterceptor', () => {
  it('limits the master to one file of at most 512 MiB streamed to disk', () => {
    ReleaseAudioInterceptor()
    const options = lastInterceptorOptions('audio')

    expect(options.limits).toEqual({ fileSize: 536_870_912, files: 1 })
    expect(options.storage).toEqual({ kind: 'disk' })
  })

  it('maps every accepted master type to a server-chosen extension', () => {
    expect(RELEASE_AUDIO_EXTENSION_BY_MIME).toEqual({
      'audio/wav': '.wav',
      'audio/x-wav': '.wav',
      'audio/wave': '.wav',
      'audio/flac': '.flac',
      'audio/x-flac': '.flac',
      'audio/mpeg': '.mp3',
      'audio/ogg': '.ogg',
    })
  })

  it.each(Object.keys(RELEASE_AUDIO_EXTENSION_BY_MIME))('accepts %s masters', (mimetype) => {
    ReleaseAudioInterceptor()
    expect(runFilter(lastInterceptorOptions('audio'), mimetype)).toEqual([null, true])
  })

  it.each(['audio/aac', 'image/png', 'toString'])('rejects %p masters with a 400', (mimetype) => {
    ReleaseAudioInterceptor()
    const [error, accepted] = runFilter(lastInterceptorOptions('audio'), mimetype)

    expect(accepted).toBe(false)
    expect(error).toBeInstanceOf(BadRequestException)
    expect(error?.message).toBe(RELEASE_ERRORS.AUDIO_TYPE_INVALID)
  })

  it('stores masters in the private upload directory', () => {
    jest.mocked(getUploadTempDir).mockReturnValue('/private/uploads')

    expect(runDestination()).toEqual([null, '/private/uploads'])
  })

  it('reports an unusable upload directory to multer instead of throwing', () => {
    const failure = new Error('upload dir is not private')
    jest.mocked(getUploadTempDir).mockImplementation(() => {
      throw failure
    })

    expect(runDestination()).toEqual([failure, ''])
  })

  it('names a master by a random UUID and the extension of its MIME type', () => {
    expect(runFilename('audio/x-flac')).toMatch(new RegExp(`^${UUID_PATTERN}\\.flac$`))
    expect(runFilename('audio/mpeg')).toMatch(new RegExp(`^${UUID_PATTERN}\\.mp3$`))
    expect(runFilename('audio/wav')).not.toBe(runFilename('audio/wav'))
  })

  it('names a master of an unmapped type without any extension', () => {
    expect(runFilename('audio/unknown')).toMatch(new RegExp(`^${UUID_PATTERN}$`))
  })
})
