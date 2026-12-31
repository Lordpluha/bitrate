import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { followedArtistsQuery } from './followedArtistsQuery'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  GET: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.GET.mockReset())

const artistOf = (id: string) => ({ id, username: `user-${id}` })

/** Answers page `n` with the n-th artist of a two-artist follow list. */
const stubTwoPages = () =>
  api.GET.mockImplementation(async (_path, init) => {
    const { page } = (init as { params: { query: { page: number } } }).params.query
    return {
      data: { data: [artistOf(`ar${page}`)], total: 2, page, limit: 100 },
      response: new Response(null),
    }
  })

const fetchFollowed = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } }).fetchQuery(
    followedArtistsQuery,
  )

describe('followedArtistsQuery', () => {
  it('collects every page of followed artists', async () => {
    stubTwoPages()
    await expect(fetchFollowed()).resolves.toEqual([artistOf('ar1'), artistOf('ar2')])
  })

  it('asks for each page with the whole-list page size', async () => {
    stubTwoPages()
    await fetchFollowed()
    expect(api.GET).toHaveBeenNthCalledWith(1, '/api/v1/users/me/following/artists', {
      params: { query: { page: 1, limit: 100 } },
    })
    expect(api.GET).toHaveBeenNthCalledWith(2, '/api/v1/users/me/following/artists', {
      params: { query: { page: 2, limit: 100 } },
    })
  })

  it('keys the cache under the followed artists', () => {
    expect(followedArtistsQuery.queryKey).toEqual(['artists', 'followed'])
  })
})
