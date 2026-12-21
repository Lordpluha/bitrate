import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { categoryPlaylistsQuery } from './categoryPlaylistsQuery'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  GET: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.GET.mockReset())

const playlist = { id: 'p1', title: 'Synthwave', userId: 'u1' }

const stubPlaylists = () =>
  api.GET.mockResolvedValue({
    data: { data: [playlist], total: 1, page: 1, limit: 30 },
    response: new Response(null),
  })

const fetchPlaylists = (slug: string) =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } }).fetchQuery(
    categoryPlaylistsQuery(slug),
  )

describe('categoryPlaylistsQuery', () => {
  it('asks for the first thirty playlists of the category', async () => {
    stubPlaylists()
    await fetchPlaylists('synthwave')
    expect(api.GET).toHaveBeenCalledWith('/api/v1/browse/categories/{slug}/playlists', {
      params: { path: { slug: 'synthwave' }, query: { page: 1, limit: 30 } },
    })
  })

  it('resolves to the playlists of the page', async () => {
    stubPlaylists()
    await expect(fetchPlaylists('synthwave')).resolves.toEqual([playlist])
  })

  it('keys the cache by category slug', () => {
    expect(categoryPlaylistsQuery('synthwave').queryKey).toEqual([
      'browse',
      'categories',
      'synthwave',
      'playlists',
    ])
  })
})
