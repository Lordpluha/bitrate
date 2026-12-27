import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { likedAlbumsQuery } from './likedAlbumsQuery'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  GET: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.GET.mockReset())

const albumOf = (id: string) => ({ id, title: `Album ${id}`, artistId: 'ar1' })

/** Answers page `n` with the n-th album of a two-album library. */
const stubTwoPages = () =>
  api.GET.mockImplementation(async (_path, init) => {
    const { page } = (init as { params: { query: { page: number } } }).params.query
    return {
      data: { data: [albumOf(`a${page}`)], total: 2, page, limit: 100 },
      response: new Response(null),
    }
  })

const fetchLiked = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } }).fetchQuery(likedAlbumsQuery)

describe('likedAlbumsQuery', () => {
  it('collects every page of saved albums', async () => {
    stubTwoPages()
    await expect(fetchLiked()).resolves.toEqual([albumOf('a1'), albumOf('a2')])
  })

  it('asks for each page with the whole-list page size', async () => {
    stubTwoPages()
    await fetchLiked()
    expect(api.GET).toHaveBeenNthCalledWith(1, '/api/v1/albums/liked', {
      params: { query: { page: 1, limit: 100 } },
    })
    expect(api.GET).toHaveBeenNthCalledWith(2, '/api/v1/albums/liked', {
      params: { query: { page: 2, limit: 100 } },
    })
  })
})
