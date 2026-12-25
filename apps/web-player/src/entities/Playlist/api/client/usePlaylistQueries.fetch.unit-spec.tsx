import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { get } = vi.hoisted(() => ({ get: vi.fn() }))

vi.mock('@shared/api/client', () => ({
  clientFetchClient: { GET: get },
  queryOptions: (method: string, path: string, init: unknown) => ({
    queryKey: [method, path, init],
  }),
  useQuery: vi.fn(),
}))

import { apiQueryKeys } from '@shared/api/queryKeys'
import { useLikedPlaylists, usePlaylist } from './usePlaylistQueries'
import {
  answer,
  createWrapper,
  playlistRow,
} from './usePlaylistQueries.fixtures'

const liked = (id: string) => {
  const { _count, tracks, ...row } = playlistRow(id)
  return row
}

beforeEach(() => {
  get.mockReset()
})

describe('usePlaylist', () => {
  it('hands the loaded playlist to onSuccess once', async () => {
    get.mockResolvedValue(answer(200, { id: 'pl1', tracks: [] }))
    const onSuccess = vi.fn()
    const { result } = renderHook(
      () => usePlaylist('pl1', onSuccess),
      createWrapper(),
    )

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(onSuccess).toHaveBeenCalledTimes(1)
    expect(onSuccess).toHaveBeenCalledWith({ id: 'pl1', tracks: [] })
  })

  it('loads the playlist without an onSuccess callback', async () => {
    get.mockResolvedValue(answer(200, { id: 'pl1', tracks: [] }))
    const { result } = renderHook(() => usePlaylist('pl1'), createWrapper())

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data).toEqual({ id: 'pl1', tracks: [] })
  })

  it('loads nothing and reports nothing without a playlist id', async () => {
    const onSuccess = vi.fn()
    const { result } = renderHook(
      () => usePlaylist('', onSuccess),
      createWrapper(),
    )

    await act(async () => {})

    expect(get).not.toHaveBeenCalled()
    expect(onSuccess).not.toHaveBeenCalled()
    expect(result.current.fetchStatus).toBe('idle')
  })
})

describe('useLikedPlaylists', () => {
  it('loads every page of liked playlists into one cached list', async () => {
    get.mockImplementation(
      (_path: string, init: { params: { query: { page: number } } }) => {
        const { page } = init.params.query
        return Promise.resolve(
          answer(200, { data: [liked(`p${page}`)], limit: 1, page, total: 2 }),
        )
      },
    )
    const { client, wrapper } = createWrapper()
    const { result } = renderHook(() => useLikedPlaylists(), { wrapper })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(get).toHaveBeenCalledWith('/api/v1/playlists/liked', {
      params: { query: { limit: 100, page: 1 } },
    })
    expect(get).toHaveBeenCalledWith('/api/v1/playlists/liked', {
      params: { query: { limit: 100, page: 2 } },
    })
    expect(result.current.data).toEqual([liked('p1'), liked('p2')])
    expect(client.getQueryData(apiQueryKeys.playlists.liked)).toEqual(
      result.current.data,
    )
  })

  it('fails when the API refuses a page', async () => {
    get.mockResolvedValue(
      answer(401, { data: [], limit: 1, page: 1, total: 0 }),
    )
    const { result } = renderHook(() => useLikedPlaylists(), createWrapper())

    await waitFor(() => expect(result.current.isError).toBe(true))
  })

  it('loads nothing while disabled', async () => {
    renderHook(() => useLikedPlaylists(false), createWrapper())

    await act(async () => {})

    expect(get).not.toHaveBeenCalled()
  })
})
