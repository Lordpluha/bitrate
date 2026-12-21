import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { userPlaylistsQuery } from './userPlaylistsQuery'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  GET: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.GET.mockReset())

const playlistOf = (id: string, isPublic?: boolean) => ({
  id,
  title: `Playlist ${id}`,
  userId: 'u1',
  ...(isPublic === undefined ? {} : { isPublic }),
})

const stubPlaylists = (data: unknown[]) =>
  api.GET.mockResolvedValue({
    data: { data, total: data.length, page: 1, limit: 30 },
    response: new Response(null),
  })

const fetchUserPlaylists = (userId: string) =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } }).fetchQuery(
    userPlaylistsQuery(userId),
  )

describe('userPlaylistsQuery', () => {
  it("asks for the first page of the listener's playlists", async () => {
    stubPlaylists([])
    await fetchUserPlaylists('u1')
    expect(api.GET).toHaveBeenCalledWith('/api/v1/playlists', {
      params: { query: { userId: 'u1', page: 1, limit: 30 } },
    })
  })

  it('keeps public playlists and those without a visibility flag', async () => {
    const shown = [playlistOf('p1', true), playlistOf('p2')]
    stubPlaylists(shown)
    await expect(fetchUserPlaylists('u1')).resolves.toEqual(shown)
  })

  it('hides private playlists', async () => {
    stubPlaylists([playlistOf('p1', false), playlistOf('p2', true)])
    await expect(fetchUserPlaylists('u1')).resolves.toEqual([playlistOf('p2', true)])
  })

  it('keys the cache by user id', () => {
    expect(userPlaylistsQuery('u1').queryKey).toEqual(['playlists', 'by-user', 'u1'])
  })
})
