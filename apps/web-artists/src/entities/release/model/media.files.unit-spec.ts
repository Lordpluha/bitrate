import { describe, expect, it } from 'vitest'
import { AUDIO_ACCEPT, audioFileProblem, coverFileProblem } from './media'

const MIB = 1024 * 1024

/** A file of the given MIME type that reports `size` bytes without allocating them. */
function fileOf(type: string, size: number): File {
  const file = new File([], 'upload', { type })
  Object.defineProperty(file, 'size', { value: size })
  return file
}

describe('coverFileProblem', () => {
  it.each(['image/jpeg', 'image/png', 'image/webp'])(
    'accepts a small %s cover',
    (type) => {
      expect(coverFileProblem(fileOf(type, 1024))).toBeNull()
    },
  )

  it('refuses a cover of an unsupported type', () => {
    expect(coverFileProblem(fileOf('image/gif', 1024))).toBe('media.coverType')
  })

  it('accepts a cover of exactly 20 MiB', () => {
    expect(coverFileProblem(fileOf('image/png', 20 * MIB))).toBeNull()
  })

  it('refuses a cover larger than 20 MiB', () => {
    expect(coverFileProblem(fileOf('image/png', 20 * MIB + 1))).toBe(
      'media.coverSize',
    )
  })
})

describe('audioFileProblem', () => {
  it.each([
    'audio/wav',
    'audio/x-wav',
    'audio/wave',
    'audio/flac',
    'audio/x-flac',
    'audio/mpeg',
    'audio/ogg',
  ])('accepts a %s master', (type) => {
    expect(audioFileProblem(fileOf(type, 1024))).toBeNull()
  })

  it('refuses a master of an unsupported type', () => {
    expect(audioFileProblem(fileOf('audio/aac', 1024))).toBe('media.audioType')
  })

  it('accepts a master of exactly 512 MiB', () => {
    expect(audioFileProblem(fileOf('audio/wav', 512 * MIB))).toBeNull()
  })

  it('refuses a master larger than 512 MiB', () => {
    expect(audioFileProblem(fileOf('audio/wav', 512 * MIB + 1))).toBe(
      'media.audioSize',
    )
  })
})

describe('AUDIO_ACCEPT', () => {
  it('lists the extensions and every accepted MIME type', () => {
    expect(AUDIO_ACCEPT.split(',')).toEqual([
      '.wav',
      '.flac',
      '.mp3',
      '.ogg',
      'audio/wav',
      'audio/x-wav',
      'audio/wave',
      'audio/flac',
      'audio/x-flac',
      'audio/mpeg',
      'audio/ogg',
    ])
  })
})
