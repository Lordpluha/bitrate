import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { artistFeaturingQuery } from './artistFeaturingQuery'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  GET: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.GET.mockReset())

const playlist = { id: 'p1', title: 'Late night', userId: 'u1' }

const stubPlaylists = () =>
  api.GET.mockResolvedValue({
    data: { data: [playlist], total: 1, page: 1, limit: 12 },
    response: new Response(null),
  })

const fetchFeaturing = (artistId: string) =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } }).fetchQuery(
    artistFeaturingQuery(artistId),
  )

describe('artistFeaturingQuery', () => {
  it('asks for the first page of twelve playlists featuring the artist', async () => {
    stubPlaylists()
    await fetchFeaturing('ar1')
    expect(api.GET).toHaveBeenCalledWith('/api/v1/artists/{id}/playlists', {
      params: { path: { id: 'ar1' }, query: { page: 1, limit: 12 } },
    })
  })

  it('resolves to the playlists of the page', async () => {
    stubPlaylists()
    await expect(fetchFeaturing('ar1')).resolves.toEqual([playlist])
  })

  it('keys the cache by artist id', () => {
    expect(artistFeaturingQuery('ar1').queryKey).toEqual(['artists', 'featuring', 'ar1'])
  })
})
