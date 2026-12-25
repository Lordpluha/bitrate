import { describe, expect, it } from 'vitest'
import { normalizeSearchResponse } from './hooks'
import { searchResponseSchema } from './search.schemas'

type ResultFields = {
  artistId?: string | null
  id: string
  image?: string | null
  ownerId?: string | null
  rank?: number
  subtitle?: string | null
  title: string
  type: 'albums' | 'artists' | 'playlists' | 'tracks'
}

const result = (fields: ResultFields) => ({
  artistId: null,
  image: null,
  ownerId: null,
  rank: 0.5,
  subtitle: null,
  ...fields,
})

const parse = (data: Partial<Record<ResultFields['type'], ResultFields[]>>) =>
  searchResponseSchema.parse({
    data: Object.fromEntries(
      Object.entries(data).map(([type, items = []]) => [
        type,
        items.map(result),
      ]),
    ),
    totals: {},
    total: 1,
    page: 1,
    limit: 10,
    limitPerType: 10,
    topResult: null,
  })

describe('normalizeSearchResponse', () => {
  it('keeps the artist name the search returns for a track', () => {
    const parsed = parse({
      tracks: [
        {
          id: 't1',
          title: 'Night Signal',
          subtitle: 'Mira Sol',
          type: 'tracks',
          artistId: 'a1',
          rank: 0.9,
        },
      ],
    })

    expect(normalizeSearchResponse(parsed).tracks[0]).toMatchObject({
      artistId: 'a1',
      artistName: 'Mira Sol',
    })
  })

  it('maps an album to its cover and artist', () => {
    const parsed = parse({
      albums: [
        {
          artistId: 'a1',
          id: 'al1',
          image: 'cover.webp',
          rank: 0.8,
          title: 'Afterglow',
          type: 'albums',
        },
      ],
    })

    expect(normalizeSearchResponse(parsed).albums).toEqual([
      {
        artistId: 'a1',
        cover: 'cover.webp',
        id: 'al1',
        rank: 0.8,
        title: 'Afterglow',
      },
    ])
  })

  it('leaves an album without a known artist with an empty artist id', () => {
    const parsed = parse({
      albums: [{ id: 'al2', title: 'Orphan', type: 'albums' }],
    })

    expect(normalizeSearchResponse(parsed).albums[0]?.artistId).toBe('')
  })

  it('maps an artist to an avatar, bio and username', () => {
    const parsed = parse({
      artists: [
        {
          id: 'ar1',
          image: 'avatar.webp',
          rank: 0.7,
          subtitle: 'Synthwave from Kyiv',
          title: 'Mira Sol',
          type: 'artists',
        },
      ],
    })

    expect(normalizeSearchResponse(parsed).artists).toEqual([
      {
        avatar: 'avatar.webp',
        bio: 'Synthwave from Kyiv',
        id: 'ar1',
        rank: 0.7,
        username: 'Mira Sol',
      },
    ])
  })

  it('marks every playlist the search finds as public', () => {
    const parsed = parse({
      playlists: [
        { id: 'p1', ownerId: 'u1', title: 'Night Drive', type: 'playlists' },
      ],
    })

    expect(normalizeSearchResponse(parsed).playlists[0]).toMatchObject({
      isPublic: true,
      userId: 'u1',
    })
  })
})
