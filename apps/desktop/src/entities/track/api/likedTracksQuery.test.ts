import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { likedTracksQuery } from './likedTracksQuery'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  GET: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.GET.mockReset())

const trackOf = (id: string) => ({ id, title: `Track ${id}`, cover: null, artistId: 'a1' })

/** Answers page `n` with the n-th track of a two-track list. */
const stubTwoPages = () =>
  api.GET.mockImplementation(async (_path, init) => {
    const { page } = (init as { params: { query: { page: number } } }).params.query
    return {
      data: { data: [trackOf(`t${page}`)], total: 2, page, limit: 100 },
      response: new Response(null),
    }
  })

const fetchLiked = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } }).fetchQuery(likedTracksQuery)

describe('likedTracksQuery', () => {
  it('collects every page of the liked tracks', async () => {
    stubTwoPages()
    await expect(fetchLiked()).resolves.toEqual([trackOf('t1'), trackOf('t2')])
  })

  it('asks for each page with the whole-list page size', async () => {
    stubTwoPages()
    await fetchLiked()
    expect(api.GET).toHaveBeenNthCalledWith(1, '/api/v1/tracks/liked', {
      params: { query: { page: 1, limit: 100 } },
    })
    expect(api.GET).toHaveBeenNthCalledWith(2, '/api/v1/tracks/liked', {
      params: { query: { page: 2, limit: 100 } },
    })
  })

  it('keys the cache under the tracks', () => {
    expect(likedTracksQuery.queryKey).toEqual(['tracks', 'liked'])
  })
})
