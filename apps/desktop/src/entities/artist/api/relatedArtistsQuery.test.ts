import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { relatedArtistsQuery } from './relatedArtistsQuery'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  GET: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.GET.mockReset())

const artist = { id: 'ar2', username: 'neon' }

const stubBody = (data: unknown) =>
  api.GET.mockResolvedValue({ data, response: new Response(null) })

const fetchRelated = (artistId: string) =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } }).fetchQuery(
    relatedArtistsQuery(artistId),
  )

describe('relatedArtistsQuery', () => {
  it('asks for eight artists related to the given one', async () => {
    stubBody([artist])
    await fetchRelated('ar1')
    expect(api.GET).toHaveBeenCalledWith('/api/v1/recommendations/related-artists/{artistId}', {
      params: { path: { artistId: 'ar1' }, query: { limit: 8 } },
    })
  })

  it('resolves a plain array answer to its artists', async () => {
    stubBody([artist])
    await expect(fetchRelated('ar1')).resolves.toEqual([artist])
  })

  it('resolves a page answer to the artists inside it', async () => {
    stubBody({ data: [artist] })
    await expect(fetchRelated('ar1')).resolves.toEqual([artist])
  })

  it('rejects an answer that is neither a list nor a page', async () => {
    stubBody({ items: [artist] })
    await expect(fetchRelated('ar1')).rejects.toThrow()
  })

  it('keys the cache by artist id', () => {
    expect(relatedArtistsQuery('ar1').queryKey).toEqual(['artists', 'related', 'ar1'])
  })
})
