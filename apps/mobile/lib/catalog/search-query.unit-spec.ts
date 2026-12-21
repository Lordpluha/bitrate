import { QueryClient } from '@tanstack/react-query'

import { fetchSearch, type SearchResponse } from './fetch-search'
import { searchQuery } from './search-query'

jest.mock('./fetch-search', () => ({ fetchSearch: jest.fn() }))

const results: SearchResponse = {
  data: { tracks: [], artists: [], albums: [], playlists: [] },
  totals: { tracks: 0, artists: 0, albums: 0, playlists: 0 },
  total: 0,
  page: 1,
  limit: 20,
  limitPerType: 20,
  topResult: null,
}

describe('searchQuery', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    queryClient = new QueryClient()
  })

  afterEach(() => {
    queryClient.clear()
    jest.mocked(fetchSearch).mockReset()
  })

  it('is keyed by the query and the filter', () => {
    expect(searchQuery('drive', 'tracks').queryKey).toEqual(['catalog', 'search', 'drive', 'tracks'])
  })

  it('runs only for a non-empty query', () => {
    expect(searchQuery('', 'all').enabled).toBe(false)
    expect(searchQuery('a', 'all').enabled).toBe(true)
  })

  it('keeps results fresh for thirty seconds', () => {
    expect(searchQuery('drive', 'all').staleTime).toBe(30_000)
  })

  it('fetches the query with its filter, cancellable by the query signal', async () => {
    jest.mocked(fetchSearch).mockResolvedValue(results)

    await expect(queryClient.fetchQuery(searchQuery('drive', 'albums'))).resolves.toEqual(results)

    expect(fetchSearch).toHaveBeenCalledWith({ query: 'drive', filter: 'albums', signal: expect.any(AbortSignal) })
  })
})
