import { describe, expect, it } from 'vitest'

import { normalizeSearchResponse } from './hooks'
import { searchHistorySchema, searchResponseSchema } from './search.schemas'

describe('search response contract', () => {
  it('keeps relationship UUIDs separate from presentation subtitles', () => {
    const artistId = '8f57987e-f3d4-4ac4-a494-d4e8311ff0fd'
    const ownerId = 'ff963b39-b327-4eb4-b2e0-71d695182d35'
    const parsed = searchResponseSchema.parse({
      data: {
        albums: [],
        artists: [],
        playlists: [
          {
            artistId: null,
            id: 'playlist-1',
            image: null,
            ownerId,
            rank: 0.7,
            subtitle: 'display-name-that-is-not-a-uuid',
            title: 'Playlist',
            type: 'playlists',
          },
        ],
        tracks: [
          {
            artistId,
            id: 'track-1',
            image: null,
            ownerId: null,
            rank: 0.9,
            subtitle: 'artist-name-that-is-not-a-uuid',
            title: 'Track',
            type: 'tracks',
          },
        ],
      },
      limit: 10,
      limitPerType: 10,
      page: 1,
      topResult: null,
      total: 2,
      totals: { albums: 0, artists: 0, playlists: 1, tracks: 1 },
    })

    const normalized = normalizeSearchResponse(parsed)

    expect(normalized.tracks[0]?.artistId).toBe(artistId)
    expect(normalized.playlists[0]?.userId).toBe(ownerId)
  })
})

const baseResponse = {
  limit: 10,
  limitPerType: 10,
  page: 1,
  topResult: null,
  total: 0,
}

const resultOfType = (type: string) => ({
  artistId: null,
  id: `${type}-1`,
  image: null,
  ownerId: null,
  rank: 1,
  subtitle: null,
  title: 'Result',
  type,
})

describe('searchResponseSchema', () => {
  it.each([
    ['album', 'albums'],
    ['albums', 'albums'],
    ['artist', 'artists'],
    ['playlist', 'playlists'],
    ['tracks', 'tracks'],
  ])('reads result type %s as %s', (sent, expected) => {
    const parsed = searchResponseSchema.parse({
      ...baseResponse,
      data: {},
      topResult: resultOfType(sent),
      totals: {},
    })

    expect(parsed.topResult?.type).toBe(expected)
  })

  it('fills buckets and totals the API left out with empty values', () => {
    const parsed = searchResponseSchema.parse({
      ...baseResponse,
      data: {},
      totals: {},
    })

    expect(parsed.data).toEqual({
      albums: [],
      artists: [],
      playlists: [],
      tracks: [],
    })
    expect(parsed.totals).toEqual({
      albums: 0,
      artists: 0,
      playlists: 0,
      tracks: 0,
    })
  })

  it('keeps the totals the API sent', () => {
    const totals = { albums: 1, artists: 2, playlists: 3, tracks: 4 }
    const parsed = searchResponseSchema.parse({
      ...baseResponse,
      data: {},
      totals,
    })

    expect(parsed.totals).toEqual(totals)
  })
})

describe('searchHistorySchema', () => {
  it('keeps every field of the history page and its entries', () => {
    const history = {
      data: [
        {
          entityId: 'track-1',
          entityType: 'track',
          id: 'history-1',
          query: 'house',
          searchedAt: '2026-01-01T00:00:00.000Z',
          userId: 'user-1',
        },
      ],
      limit: 20,
      page: 1,
      total: 1,
    }

    expect(searchHistorySchema.parse(history)).toEqual(history)
  })

  it('rejects a page without entries', () => {
    expect(() =>
      searchHistorySchema.parse({ limit: 20, page: 1, total: 0 }),
    ).toThrow()
  })
})
