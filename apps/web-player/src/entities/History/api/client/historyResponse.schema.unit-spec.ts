import { describe, expect, it } from 'vitest'

import { fallbackTrackCover } from '@/shared/constants'
import { listeningHistoryResponseSchema } from './historyResponse.schema'

const artist = { avatar: null, id: 'ar1', username: 'mira' }

const track = {
  artist,
  artistId: 'ar1',
  cover: '/covers/t1.jpg',
  duration: 180,
  id: 't1',
  title: 'Track',
}

const entry = {
  id: 'h1',
  listenedAt: '2026-11-01T00:00:00.000Z',
  track,
  trackId: 't1',
}

const parseEntry = (trackOverrides: Record<string, unknown>) =>
  listeningHistoryResponseSchema.parse([
    { ...entry, track: { ...track, ...trackOverrides } },
  ])

describe('listeningHistoryResponseSchema', () => {
  it('keeps every field of an entry, its track and the artist', () => {
    expect(listeningHistoryResponseSchema.parse([entry])).toEqual([entry])
  })

  it('reads entries from the paginated envelope', () => {
    const page = { data: [entry], limit: 20, page: 1, total: 1 }

    expect(listeningHistoryResponseSchema.parse(page)).toEqual([entry])
  })

  it('keeps the cover the API sent', () => {
    const [parsed] = parseEntry({ cover: '/covers/own.jpg' })

    expect(parsed?.track.cover).toBe('/covers/own.jpg')
  })

  it('falls back to the default cover when the track has none', () => {
    const [parsed] = parseEntry({ cover: null })

    expect(parsed?.track.cover).toBe(fallbackTrackCover)
  })

  it('accepts a track without an embedded artist', () => {
    const [parsed] = parseEntry({ artist: undefined })

    expect(parsed?.track.artist).toBeUndefined()
    expect(parsed?.track.artistId).toBe('ar1')
  })

  it.each([
    ['an entry without a track id', { ...entry, trackId: undefined }],
    ['a track without a title', { ...entry, track: { ...track, title: 1 } }],
    [
      'an artist without a username',
      { ...entry, track: { ...track, artist: { ...artist, username: 1 } } },
    ],
  ])('rejects %s', (_case, value) => {
    expect(listeningHistoryResponseSchema.safeParse([value]).success).toBe(
      false,
    )
  })
})
