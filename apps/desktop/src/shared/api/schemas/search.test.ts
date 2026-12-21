import { describe, expect, it } from 'vitest'
import { searchResponseSchema } from './search'

const hit = {
  id: 't1',
  title: 'Neon',
  subtitle: 'nova',
  image: 'covers/t1.jpg',
  type: 'track',
  artistId: 'a1',
  ownerId: null,
}

const response = {
  data: { tracks: [hit], artists: [], albums: [], playlists: [] },
  totals: { tracks: 1, artists: 0, albums: 0, playlists: 0 },
  topResult: hit,
}

describe('searchResponseSchema', () => {
  it('keeps the hits per type, the totals and the top result', () => {
    expect(searchResponseSchema.parse(response)).toEqual(response)
  })

  it('rejects a hit without a title', () => {
    const { title: _title, ...untitled } = hit
    const invalid = { ...response, data: { ...response.data, tracks: [untitled] } }
    expect(searchResponseSchema.safeParse(invalid).success).toBe(false)
  })

  it('rejects totals that are not numbers', () => {
    const invalid = { ...response, totals: { ...response.totals, tracks: '1' } }
    expect(searchResponseSchema.safeParse(invalid).success).toBe(false)
  })
})
