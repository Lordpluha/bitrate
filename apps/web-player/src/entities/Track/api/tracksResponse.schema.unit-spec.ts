import { describe, expect, it } from 'vitest'
import { tracksResponseSchema } from './trackResponse.schema'

const track = {
  artistId: 'artist-1',
  cover: 'https://cdn.test/cover.png',
  createdAt: '2026-01-01T00:00:00.000Z',
  deletedAt: null,
  discNumber: 1,
  duration: 120,
  durationTicks: null,
  explicit: false,
  fragmentTimescale: null,
  id: 'track-1',
  isrc: null,
  language: null,
  lyrics: null,
  playCount: 0,
  popularity: 0,
  previewUrl: null,
  processingAttempts: 0,
  processingError: null,
  processingFinishedAt: null,
  processingStartedAt: null,
  processingStatus: 'READY',
  publishedAt: null,
  releaseDate: null,
  title: 'Untitled',
  trackNumber: null,
  updatedAt: '2026-01-01T00:00:00.000Z',
}

describe('tracksResponseSchema', () => {
  it('accepts a bare list of tracks', () => {
    expect(tracksResponseSchema.parse([track])).toEqual([track])
  })

  it('unwraps a list wrapped in data', () => {
    expect(tracksResponseSchema.parse({ data: [track] })).toEqual([track])
  })

  it('rejects a wrapper whose data is not a track list', () => {
    expect(
      tracksResponseSchema.safeParse({ data: [{ id: 'x' }] }).success,
    ).toBe(false)
  })
})
