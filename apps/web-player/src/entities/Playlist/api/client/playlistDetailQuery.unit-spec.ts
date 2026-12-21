import { ApiRequestError } from '@shared/api/errors'
import { QueryClient } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { get } = vi.hoisted(() => ({ get: vi.fn() }))

vi.mock('@shared/api/client', () => ({
  clientFetchClient: { GET: get },
  queryOptions: (method: string, path: string, init: unknown) => ({
    queryKey: [method, path, init],
  }),
  useQuery: vi.fn(),
}))

import { playlistDetailQuery } from './usePlaylistQueries'

const answer = (status: number, data?: unknown) => ({
  data,
  response: new Response(null, { status }),
})

const fetchPlaylist = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } }).fetchQuery(
    playlistDetailQuery('playlist-1'),
  )

beforeEach(() => {
  get.mockReset()
})

describe('playlistDetailQuery', () => {
  it('revalidates with the API instead of reusing the browser cache', async () => {
    /**
     * The API marks playlists cacheable for 30s; a refetch after adding a track must not get
     * the browser's stale copy, or the page keeps offering the track and adds it twice.
     */
    get.mockResolvedValue(answer(200, { id: 'playlist-1', tracks: [] }))

    await fetchPlaylist()

    expect(get).toHaveBeenCalledWith(
      '/api/v1/playlists/{id}',
      expect.objectContaining({
        cache: 'no-cache',
        params: { path: { id: 'playlist-1' } },
      }),
    )
  })

  it('keeps the playlist and its tracks', async () => {
    const tracks = [{ id: 'track-1' }]
    get.mockResolvedValue(
      answer(200, { id: 'playlist-1', title: 'Mix', tracks }),
    )

    await expect(fetchPlaylist()).resolves.toEqual({
      id: 'playlist-1',
      title: 'Mix',
      tracks,
    })
  })

  it('gives a playlist without tracks an empty list', async () => {
    get.mockResolvedValue(answer(200, { id: 'playlist-1', title: 'Mix' }))

    await expect(fetchPlaylist()).resolves.toEqual({
      id: 'playlist-1',
      title: 'Mix',
      tracks: [],
    })
  })

  it('fails with the API status when the API refuses the read', async () => {
    get.mockResolvedValue(answer(404, { id: 'playlist-1', tracks: [] }))

    const error = await fetchPlaylist().catch((reason: unknown) => reason)

    expect(error).toBeInstanceOf(ApiRequestError)
    expect(error).toMatchObject({ status: 404 })
  })

  it('fails with 502 when the API answers with an empty body', async () => {
    get.mockResolvedValue(answer(200))

    const error = await fetchPlaylist().catch((reason: unknown) => reason)

    expect(error).toBeInstanceOf(ApiRequestError)
    expect(error).toMatchObject({ status: 502 })
  })

  it('keeps a playlist cached for ten minutes and handles its errors on the page', () => {
    const options = playlistDetailQuery('playlist-1')

    expect(options.gcTime).toBe(600_000)
    expect(options.meta).toEqual({ suppressErrorToast: true })
  })
})
