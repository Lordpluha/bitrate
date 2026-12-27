import type { MusicTrack } from '@entities/music'
import { releaseAudioUrl } from '@entities/release'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { canPreview, previewKey, previewTrack } from './previewTrack'

const playableAudioUrl = vi.hoisted(() =>
  vi.fn<(url: string) => Promise<string>>(),
)

vi.mock('@entities/release', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@entities/release')>()),
  playableAudioUrl,
}))

const trackId = '019a0000-0000-7000-8000-000000000501'
const releaseId = '019a0000-0000-7000-8000-000000000502'

const track = (overrides: Partial<MusicTrack> = {}): MusicTrack => ({
  id: trackId,
  title: 'Night Drive',
  artistName: 'Nova',
  version: 'ORIGINAL',
  status: 'DRAFT',
  duration: 180,
  cover: null,
  previewUrl: null,
  isDemo: false,
  updatedAt: '2026-11-04T12:00:00.000Z',
  release: null,
  acceptsChanges: false,
  hasPendingChanges: false,
  ...overrides,
})

const inRelease = { id: releaseId, title: 'Night Drive EP' }

afterEach(() => {
  playableAudioUrl.mockReset()
})

describe('canPreview', () => {
  it('plays a row with a preview URL', () => {
    expect(canPreview(track({ previewUrl: 'https://cdn.example/a.mp3' }))).toBe(
      true,
    )
  })

  it('plays a release track without a preview URL', () => {
    expect(canPreview(track({ release: inRelease }))).toBe(true)
  })

  it('cannot play a loose track without a preview URL', () => {
    expect(canPreview(track())).toBe(false)
  })
})

describe('previewKey', () => {
  it('shares the release workspace key for a release track', () => {
    expect(previewKey(track({ release: inRelease }))).toBe(
      `${releaseId}:${trackId}`,
    )
  })

  it('uses the track id for a loose track', () => {
    expect(previewKey(track())).toBe(trackId)
  })
})

describe('previewTrack', () => {
  it('describes the row for the player', () => {
    const cover = 'https://cdn.example/cover.webp'
    expect(previewTrack(track({ cover, release: inRelease }))).toMatchObject({
      key: `${releaseId}:${trackId}`,
      title: 'Night Drive',
      subtitle: 'Nova',
      coverUrl: cover,
      releaseId,
    })
  })

  it('has no cover or release for a loose track', () => {
    const row = previewTrack(track({ previewUrl: 'https://cdn.example/a.mp3' }))
    expect(row.coverUrl).toBeNull()
    expect(row.releaseId).toBeUndefined()
  })

  it('plays the preview URL first', async () => {
    const previewUrl = 'https://cdn.example/a.mp3'
    const row = previewTrack(track({ previewUrl, release: inRelease }))
    await expect(row.resolve()).resolves.toBe(previewUrl)
    expect(playableAudioUrl).not.toHaveBeenCalled()
  })

  it('plays the private master of a release track', async () => {
    playableAudioUrl.mockResolvedValue('blob:master')
    const row = previewTrack(track({ release: inRelease }))
    await expect(row.resolve()).resolves.toBe('blob:master')
    expect(playableAudioUrl).toHaveBeenCalledWith(
      releaseAudioUrl(releaseId, trackId),
    )
  })

  it('rejects with a catalog key when nothing can play', async () => {
    await expect(previewTrack(track()).resolve()).rejects.toThrow(
      'music.preview.unavailable',
    )
  })
})
