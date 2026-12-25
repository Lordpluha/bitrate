import { QueryClient } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Track } from '@/shared/api/schemas/catalog'
import type { ArtistRef } from '@/shared/api/schemas/common'
import { resolveTrackArtists } from './resolveTrackArtists'

type FetchArtist = (id: string) => Promise<ArtistRef | null>

const fetchArtist = vi.hoisted(() => vi.fn<FetchArtist>())

vi.mock('@/entities/artist/api/artistQuery', () => ({
  artistQuery: (id: string) => ({
    queryKey: ['artists', 'by-id', id],
    queryFn: () => fetchArtist(id),
  }),
}))

const nova: ArtistRef = { id: 'a1', username: 'Nova', avatar: null }
const echo: ArtistRef = { id: 'a3', username: 'Echo', avatar: null }

const track = (id: string, artistId: string, artist?: ArtistRef): Track => ({
  id,
  title: `Track ${id}`,
  cover: null,
  artistId,
  duration: 120,
  ...(artist ? { artist } : {}),
})

let client: QueryClient

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
})

afterEach(() => {
  client.clear()
  fetchArtist.mockReset()
})

describe('resolveTrackArtists', () => {
  it('looks up each artist the tracks did not embed, once', async () => {
    fetchArtist.mockImplementation(async (id) => (id === 'a1' ? nova : null))
    const tracks = [
      track('t1', 'a1'),
      track('t2', 'a1'),
      track('t3', 'a2', { id: 'a2', username: 'Embedded', avatar: null }),
    ]

    const artists = await resolveTrackArtists(client, tracks)

    expect(fetchArtist).toHaveBeenCalledExactlyOnceWith('a1')
    expect([...artists]).toEqual([['a1', nova]])
  })

  it('leaves out artists that fail to load or do not exist', async () => {
    fetchArtist.mockImplementation(async (id) => {
      if (id === 'a1') throw new Error('offline')
      return id === 'a3' ? echo : null
    })
    const tracks = [track('t1', 'a1'), track('t2', 'a2'), track('t3', 'a3')]

    const artists = await resolveTrackArtists(client, tracks)

    expect([...artists]).toEqual([['a3', echo]])
  })

  it('needs no lookup when every track embeds its artist', async () => {
    const artists = await resolveTrackArtists(client, [track('t1', 'a1', nova)])

    expect(fetchArtist).not.toHaveBeenCalled()
    expect(artists.size).toBe(0)
  })
})
