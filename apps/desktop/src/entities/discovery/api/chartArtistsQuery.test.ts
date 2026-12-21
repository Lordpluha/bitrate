import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { chartArtistsQuery } from './chartArtistsQuery'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  GET: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.GET.mockReset())

const item = { id: 'ar1', username: 'synth', listeners: 7 }

const stubPage = () =>
  api.GET.mockResolvedValue({
    data: { data: [item], total: 1, page: 1, limit: 50 },
    response: new Response(null),
  })

const fetchList = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } }).fetchQuery(
    chartArtistsQuery('viral'),
  )

describe('chartArtistsQuery', () => {
  it('asks for the first 50 chart artists', async () => {
    stubPage()
    await fetchList()
    expect(api.GET).toHaveBeenCalledWith('/api/v1/charts/artists', {
      params: { query: { scope: 'viral', page: 1, limit: 50 } },
    })
  })

  it('resolves to the validated items of the page', async () => {
    stubPage()
    await expect(fetchList()).resolves.toEqual([item])
  })

  it('keys the cache by scope', () => {
    expect(chartArtistsQuery('viral').queryKey).toEqual(['charts', 'artists', 'viral'])
  })
})
