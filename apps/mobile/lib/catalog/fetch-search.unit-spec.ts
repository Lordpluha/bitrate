import { api } from '@/lib/api/client'

import { fetchSearch } from './fetch-search'

jest.mock('@/lib/api/client', () => ({ api: { GET: jest.fn() } }))

const track = { id: 't1', title: 'Adventure', type: 'tracks' }
const artist = { id: 'a1', username: 'nova', type: 'artists' }

function searchResponds(status: number, data?: object) {
  jest.mocked(api.GET).mockResolvedValue({ data, response: new Response(null, { status }) } as never)
}

describe('fetchSearch', () => {
  afterEach(() => {
    jest.mocked(api.GET).mockReset()
  })

  it('returns every result type although a filtered response carries only the requested one', async () => {
    searchResponds(200, { data: { tracks: [track] }, total: 1 })

    const result = await fetchSearch({ query: 'a', filter: 'tracks', signal: new AbortController().signal })

    expect(result.data).toEqual({ tracks: [track], artists: [], albums: [], playlists: [] })
  })

  it('fills in an empty track list when another type was requested', async () => {
    searchResponds(200, { data: { artists: [artist] }, total: 1 })

    const result = await fetchSearch({ query: 'n', filter: 'artists', signal: new AbortController().signal })

    expect(result).toEqual({ data: { tracks: [], artists: [artist], albums: [], playlists: [] }, total: 1 })
  })

  it('asks for the filtered type only, twenty results each, cancellable by the signal', async () => {
    searchResponds(200, { data: {}, total: 0 })
    const { signal } = new AbortController()

    await fetchSearch({ query: 'drive', filter: 'albums', signal })

    expect(api.GET).toHaveBeenCalledWith('/api/v1/search', {
      params: { query: { q: 'drive', limit: 20, types: ['albums'] } },
      signal,
    })
  })

  it('asks for every type when nothing is filtered', async () => {
    searchResponds(200, { data: {}, total: 0 })
    const { signal } = new AbortController()

    await fetchSearch({ query: 'drive', filter: 'all', signal })

    expect(api.GET).toHaveBeenCalledWith('/api/v1/search', { params: { query: { q: 'drive', limit: 20 } }, signal })
  })

  it('fails with the status of a refused search', async () => {
    searchResponds(500, { data: {}, total: 0 })
    await expect(
      fetchSearch({ query: 'a', filter: 'all', signal: new AbortController().signal }),
    ).rejects.toMatchObject({ status: 500 })
  })

  it('fails when a successful search has no body', async () => {
    searchResponds(200)
    await expect(fetchSearch({ query: 'a', filter: 'all', signal: new AbortController().signal })).rejects.toThrow(
      'Search returned no body',
    )
  })
})
