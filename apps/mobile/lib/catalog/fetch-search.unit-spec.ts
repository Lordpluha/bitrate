import { api } from '@/lib/api/client'

import { fetchSearch } from './fetch-search'

jest.mock('@/lib/api/client', () => ({ api: { GET: jest.fn() } }))

const track = { id: 't1', title: 'Adventure', type: 'tracks' }

describe('fetchSearch', () => {
  it('returns every result type although a filtered response carries only the requested one', async () => {
    jest.mocked(api.GET).mockResolvedValue({
      data: { data: { tracks: [track] }, total: 1 },
      response: new Response(null, { status: 200 }),
    } as never)

    const result = await fetchSearch({ query: 'a', filter: 'tracks', signal: new AbortController().signal })

    expect(result.data).toEqual({ tracks: [track], artists: [], albums: [], playlists: [] })
  })
})
