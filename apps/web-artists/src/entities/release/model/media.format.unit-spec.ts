import { apiBaseUrl } from '@shared/api'
import { describe, expect, it } from 'vitest'
import {
  formatBytes,
  releaseAudioUrl,
  releaseCoverUrl,
  titleFromFileName,
} from './media'

describe('releaseCoverUrl', () => {
  it('serves an API static path from the API origin', () => {
    expect(releaseCoverUrl('/static/releases/covers/a.jpg')).toBe(
      `${apiBaseUrl}/static/releases/covers/a.jpg`,
    )
  })

  it('keeps a path that only ends with the static folder', () => {
    expect(releaseCoverUrl('https://cdn.example/static/')).toBe(
      'https://cdn.example/static/',
    )
  })
})

describe('releaseAudioUrl', () => {
  it('points at the owner-only audio route of the track', () => {
    expect(releaseAudioUrl('r1', 't1')).toBe(
      `${apiBaseUrl}/api/v1/artists/me/releases/r1/tracks/t1/audio`,
    )
  })
})

describe('titleFromFileName', () => {
  it.each([
    ['song.wav', 'song'],
    ['song.v2.wav', 'song.v2'],
    ['my__new_song.flac', 'my new song'],
    ['  spaced .mp3', 'spaced'],
    ['no-extension', 'no-extension'],
  ])('turns %p into %p', (name, title) => {
    expect(titleFromFileName(name)).toBe(title)
  })

  it('keeps at most 255 characters', () => {
    expect(titleFromFileName(`${'a'.repeat(300)}.wav`)).toBe('a'.repeat(255))
  })
})

describe('formatBytes', () => {
  it.each([
    [0, '0 B'],
    [1023, '1023 B'],
    [1024, '1.0 KB'],
    [1536, '1.5 KB'],
    [5 * 1024 * 1024, '5.0 MB'],
    [3 * 1024 ** 3, '3.0 GB'],
    [1024 ** 4, '1024.0 GB'],
  ])('formats %p bytes as %p', (bytes, text) => {
    expect(formatBytes(bytes)).toBe(text)
  })
})
