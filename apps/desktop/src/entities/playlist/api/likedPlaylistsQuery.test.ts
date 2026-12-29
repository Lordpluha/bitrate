import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { likedPlaylistsQuery } from './likedPlaylistsQuery'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  GET: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.GET.mockReset())

const playlistOf = (id: string) => ({ id, title: `Playlist ${id}`, userId: 'u1' })

/** Answers page `n` with the n-th playlist of a two-playlist list. */
const stubTwoPages = () =>
  api.GET.mockImplementation(async (_path, init) => {
    const { page } = (init as { params: { query: { page: number } } }).params.query
    return {
      data: { data: [playlistOf(`p${page}`)], total: 2, page, limit: 100 },
      response: new Response(null),
    }
  })

const fetchPlaylists = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } }).fetchQuery(likedPlaylistsQuery)

describe('likedPlaylistsQuery', () => {
  it('collects every page of the liked playlists', async () => {
    stubTwoPages()
    await expect(fetchPlaylists()).resolves.toEqual([playlistOf('p1'), playlistOf('p2')])
  })

  it('asks for each page with the whole-list page size', async () => {
    stubTwoPages()
    await fetchPlaylists()
    expect(api.GET).toHaveBeenNthCalledWith(1, '/api/v1/playlists/liked', {
      params: { query: { page: 1, limit: 100 } },
    })
    expect(api.GET).toHaveBeenNthCalledWith(2, '/api/v1/playlists/liked', {
      params: { query: { page: 2, limit: 100 } },
    })
  })

  it('keys the cache under the playlists', () => {
    expect(likedPlaylistsQuery.queryKey).toEqual(['playlists', 'liked'])
  })
})
