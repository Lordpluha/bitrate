import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/shared/api/ApiError'
import { playlistQuery } from './playlistQuery'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  GET: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.GET.mockReset())

const playlist = {
  id: 'p1',
  title: 'Night drive',
  userId: 'u1',
  tracks: [{ id: 't1', title: 'Neon', artistId: 'ar1' }],
}

const stubBody = (data: unknown, status = 200) =>
  api.GET.mockResolvedValue({ data, response: new Response(null, { status }) })

const fetchPlaylist = (id: string) =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } }).fetchQuery(playlistQuery(id))

describe('playlistQuery', () => {
  it('asks for the playlist by id', async () => {
    stubBody(playlist)
    await fetchPlaylist('p1')
    expect(api.GET).toHaveBeenCalledWith('/api/v1/playlists/{id}', {
      params: { path: { id: 'p1' } },
    })
  })

  it('resolves to the validated playlist with its tracks', async () => {
    stubBody(playlist)
    await expect(fetchPlaylist('p1')).resolves.toEqual(playlist)
  })

  it('fails with the status of a missing playlist', async () => {
    stubBody(undefined, 404)
    const error = await fetchPlaylist('missing').catch((caught: unknown) => caught)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 404 })
  })

  it('keys the cache by playlist id', () => {
    expect(playlistQuery('p1').queryKey).toEqual(['playlists', 'by-id', 'p1'])
  })
})
