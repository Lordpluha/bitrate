import { describe, expect, it } from 'vitest'
import { fallbackTrackCover } from '@/shared/constants'
import {
  libraryPlaylistsResponseSchema,
  likedPlaylistsPageSchema,
  normalizePlaylistsResponse,
  playlistWithRelationsResponseSchema,
} from './playlistResponse.schema'

describe('normalizePlaylistsResponse', () => {
  it('unwraps the API pagination envelope', () => {
    const playlists = normalizePlaylistsResponse({
      data: [
        {
          cover: null,
          createdAt: '2026-01-01T00:00:00.000Z',
          description: null,
          id: 'playlist-1',
          isPublic: true,
          title: 'Focus',
          updatedAt: '2026-01-01T00:00:00.000Z',
          userId: 'user-1',
        },
      ],
      limit: 20,
      page: 1,
      total: 1,
    })

    expect(playlists).toHaveLength(1)
    expect(playlists[0]).toMatchObject({ id: 'playlist-1', tracks: [] })
  })
})

const playlist = {
  cover: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  description: null,
  id: 'playlist-1',
  isPublic: true,
  title: 'Focus',
  updatedAt: '2026-01-01T00:00:00.000Z',
  userId: 'user-1',
}

const track = {
  artistId: 'artist-1',
  cover: 'https://cdn.example/cover.jpg',
  createdAt: '2026-01-01T00:00:00.000Z',
  duration: 180,
  id: 'track-1',
  lyrics: null,
  processingAttempts: 1,
  processingError: null,
  processingFinishedAt: null,
  processingStartedAt: null,
  processingStatus: 'READY',
  releaseDate: null,
  title: 'Song',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const user = { avatar: null, id: 'user-1', username: 'listener' }

describe('playlistWithRelationsResponseSchema', () => {
  it('keeps the track fields and the owner', () => {
    const parsed = playlistWithRelationsResponseSchema.parse({
      ...playlist,
      tracks: [track],
      user,
    })

    expect(parsed.tracks).toEqual([track])
    expect(parsed.user).toEqual(user)
  })

  it('falls back to the default cover only for a track without one', () => {
    const parsed = playlistWithRelationsResponseSchema.parse({
      ...playlist,
      tracks: [track, { ...track, cover: null, id: 'track-2' }],
    })

    expect(parsed.tracks.map(({ cover }) => cover)).toEqual([
      'https://cdn.example/cover.jpg',
      fallbackTrackCover,
    ])
  })

  it.each(['PROCESSING', 'READY', 'FAILED'])(
    'accepts the %s processing status',
    (processingStatus) => {
      const parsed = playlistWithRelationsResponseSchema.parse({
        ...playlist,
        tracks: [{ ...track, processingStatus }],
      })

      expect(parsed.tracks[0]?.processingStatus).toBe(processingStatus)
    },
  )

  it('rejects an unknown processing status', () => {
    const result = playlistWithRelationsResponseSchema.safeParse({
      ...playlist,
      tracks: [{ ...track, processingStatus: 'QUEUED' }],
    })

    expect(result.success).toBe(false)
  })
})

describe('libraryPlaylistsResponseSchema', () => {
  it('keeps the track count and the track previews', () => {
    const preview = { cover: null, id: 'track-1', title: 'Song' }
    const [parsed] = libraryPlaylistsResponseSchema.parse([
      { ...playlist, _count: { tracks: 3 }, tracks: [preview] },
    ])

    expect(parsed?._count).toEqual({ tracks: 3 })
    expect(parsed?.tracks).toEqual([preview])
  })

  it('defaults missing track previews to an empty list', () => {
    const [parsed] = libraryPlaylistsResponseSchema.parse({
      data: [{ ...playlist, _count: { tracks: 0 } }],
    })

    expect(parsed?.tracks).toEqual([])
  })
})

describe('likedPlaylistsPageSchema', () => {
  it('keeps when the playlist was liked and by whom it is owned', () => {
    const page = likedPlaylistsPageSchema.parse({
      data: [{ ...playlist, likedAt: '2026-02-01T00:00:00.000Z', user }],
      limit: 20,
      page: 1,
      total: 1,
    })

    expect(page.data[0]).toMatchObject({
      likedAt: '2026-02-01T00:00:00.000Z',
      user,
    })
  })
})
