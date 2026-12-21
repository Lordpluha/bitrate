import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { topTracksQuery } from './topTracksQuery'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  GET: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.GET.mockReset())

const item = { id: 't1', title: 'Neon', artistId: 'ar1', plays: 42 }

const stubPage = () =>
  api.GET.mockResolvedValue({
    data: { data: [item], total: 1, page: 1, limit: 20 },
    response: new Response(null),
  })

const fetchList = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } }).fetchQuery(
    topTracksQuery('long'),
  )

describe('topTracksQuery', () => {
  it('asks for the first 20 top tracks', async () => {
    stubPage()
    await fetchList()
    expect(api.GET).toHaveBeenCalledWith('/api/v1/me/top/tracks', {
      params: { query: { range: 'long', page: 1, limit: 20 } },
    })
  })

  it('resolves to the validated items of the page', async () => {
    stubPage()
    await expect(fetchList()).resolves.toEqual([item])
  })

  it('keys the cache by range', () => {
    expect(topTracksQuery('long').queryKey).toEqual(['stats', 'tracks', 'long'])
  })
})
