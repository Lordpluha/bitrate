import { describe, expect, it } from 'vitest'
import { fallbackTrackCover } from '@/shared/constants'
import {
  normalizeTrackResponse,
  normalizeTracksResponse,
  trackDetailQueryKey,
} from './trackQuery'

const apiTrack = (id: string) => ({
  artistId: 'artist-1',
  cover: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  deletedAt: null,
  discNumber: 1,
  duration: 120,
  durationTicks: null,
  explicit: false,
  fragmentTimescale: null,
  id,
  isrc: null,
  language: null,
  lyrics: null,
  playCount: 3,
  popularity: 0,
  previewUrl: null,
  processingAttempts: 0,
  processingError: null,
  processingFinishedAt: null,
  processingStartedAt: null,
  processingStatus: 'READY',
  publishedAt: '2026-01-01T00:00:00.000Z',
  releaseDate: null,
  title: `Song ${id}`,
  trackNumber: null,
  updatedAt: '2026-01-01T00:00:00.000Z',
})

describe('normalizeTrackResponse', () => {
  it('returns the track with a fallback cover', () => {
    const track = normalizeTrackResponse(apiTrack('t1'))

    expect(track.id).toBe('t1')
    expect(track.playCount).toBe(3)
    expect(track.cover).toBe(fallbackTrackCover)
  })

  it('rejects a payload that is not a track', () => {
    expect(() => normalizeTrackResponse({ id: 't1' })).toThrow()
  })
})

describe('normalizeTracksResponse', () => {
  it('unwraps a list sent inside data', () => {
    const tracks = normalizeTracksResponse({
      data: [apiTrack('t1'), apiTrack('t2')],
    })

    expect(tracks.map((track) => track.id)).toEqual(['t1', 't2'])
  })

  it('accepts a bare list', () => {
    expect(normalizeTracksResponse([apiTrack('t3')])[0]?.title).toBe('Song t3')
  })
})

describe('trackDetailQueryKey', () => {
  it('matches the key of the track detail request for that track', () => {
    expect(trackDetailQueryKey('t1')).toEqual([
      'get',
      '/api/v1/tracks/{id}',
      { params: { path: { id: 't1' } } },
    ])
  })
})
