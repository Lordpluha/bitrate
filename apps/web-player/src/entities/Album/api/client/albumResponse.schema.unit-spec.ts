import { describe, expect, it } from 'vitest'

import { fallbackTrackCover } from '@/shared/constants'
import { albumResponseSchema } from './albumResponse.schema'

const track = {
  artistId: 'ar1',
  cover: '/covers/t1.jpg',
  createdAt: '2026-11-01T00:00:00.000Z',
  deletedAt: null,
  discNumber: 1,
  duration: 180,
  durationTicks: null,
  explicit: false,
  fragmentTimescale: null,
  id: 't1',
  isrc: null,
  language: null,
  lyrics: null,
  playCount: 0,
  popularity: 0,
  previewUrl: null,
  processingAttempts: 1,
  processingError: null,
  processingFinishedAt: null,
  processingStartedAt: null,
  processingStatus: 'READY',
  publishedAt: null,
  releaseDate: null,
  title: 'Track',
  trackNumber: 1,
  updatedAt: '2026-11-01T00:00:00.000Z',
}

const album = {
  artistId: 'ar1',
  cover: null,
  createdAt: '2026-11-01T00:00:00.000Z',
  description: null,
  id: 'al1',
  releaseDate: null,
  title: 'Album',
  updatedAt: '2026-11-01T00:00:00.000Z',
}

const parseTrack = (overrides: Record<string, unknown>) =>
  albumResponseSchema.safeParse({
    ...album,
    tracks: [{ ...track, ...overrides }],
  })

describe('albumResponseSchema', () => {
  it('keeps the cover of a track that has one', () => {
    const tracks = albumResponseSchema.parse({
      ...album,
      tracks: [track],
    }).tracks

    expect(tracks?.[0]?.cover).toBe('/covers/t1.jpg')
  })

  it('gives a track without a cover the fallback cover', () => {
    const parsed = parseTrack({ cover: null })

    expect(parsed.success && parsed.data.tracks?.[0]?.cover).toBe(
      fallbackTrackCover,
    )
  })

  it('accepts every processing status and rejects an unknown one', () => {
    for (const status of ['PROCESSING', 'READY', 'FAILED']) {
      expect(parseTrack({ processingStatus: status }).success).toBe(true)
    }
    expect(parseTrack({ processingStatus: 'QUEUED' }).success).toBe(false)
  })

  it('accepts every release type and rejects an unknown one', () => {
    for (const type of ['ALBUM', 'SINGLE', 'EP', 'COMPILATION']) {
      expect(albumResponseSchema.safeParse({ ...album, type }).success).toBe(
        true,
      )
    }
    expect(
      albumResponseSchema.safeParse({ ...album, type: 'MIXTAPE' }).success,
    ).toBe(false)
  })

  it('rejects a track missing a required field', () => {
    const { title: _title, ...untitled } = track

    expect(
      albumResponseSchema.safeParse({ ...album, tracks: [untitled] }).success,
    ).toBe(false)
  })
})
