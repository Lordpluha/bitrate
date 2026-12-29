import type { UseQueryOptions } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

type ListOptions = Omit<UseQueryOptions, 'queryFn' | 'queryKey'>

const api = vi.hoisted(() => ({ send: vi.fn() }))

/** Stands in for openapi-react-query: sends the request and throws its error. */
vi.mock('@shared/api/client', async () => {
  const { useQuery } = await import('@tanstack/react-query')
  return {
    clientFetchClient: { GET: vi.fn() },
    queryOptions: (method: string, path: string, init: unknown) => ({
      queryKey: [method, path, init],
    }),
    useQuery: (
      method: string,
      path: string,
      init: unknown,
      options: ListOptions,
    ) =>
      useQuery({
        ...options,
        queryFn: async () => {
          const { data, error } = await api.send(method, path, init)
          if (error) throw error
          return data
        },
        queryKey: [method, path, init],
      }),
  }
})

import { useMyPlaylists, useUserPlaylists } from './usePlaylistQueries'
import { createWrapper, playlistRow } from './usePlaylistQueries.fixtures'

const page = (...ids: string[]) => ({
  data: ids.map(playlistRow),
  limit: 50,
  page: 1,
  total: ids.length,
})

beforeEach(() => {
  vi.clearAllMocks()
})

describe('useUserPlaylists', () => {
  it("loads the first page of the person's playlists as a list", async () => {
    api.send.mockResolvedValue({ data: page('p1', 'p2'), error: undefined })
    const { result } = renderHook(() => useUserPlaylists('u1'), createWrapper())

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(api.send).toHaveBeenCalledWith('get', '/api/v1/playlists', {
      params: { query: { limit: 50, page: 1, userId: 'u1' } },
    })
    expect(result.current.data?.map(({ id }) => id)).toEqual(['p1', 'p2'])
  })

  it('loads nothing without a person', async () => {
    renderHook(() => useUserPlaylists(''), createWrapper())

    await act(async () => {})

    expect(api.send).not.toHaveBeenCalled()
  })

  it('does not retry a failed load', async () => {
    api.send.mockResolvedValue({ data: undefined, error: new Error('boom') })
    const { result } = renderHook(() => useUserPlaylists('u1'), createWrapper())

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(api.send).toHaveBeenCalledTimes(1)
  })
})

describe('useMyPlaylists', () => {
  it('loads my playlists as a list that stays fresh for a minute', async () => {
    api.send.mockResolvedValue({ data: page('p1'), error: undefined })
    const { result } = renderHook(() => useMyPlaylists(), createWrapper())

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(api.send).toHaveBeenCalledWith('get', '/api/v1/playlists/me', {})
    expect(result.current.data).toEqual([playlistRow('p1')])
    expect(result.current.isStale).toBe(false)
  })

  it('does not retry a failed load', async () => {
    api.send.mockResolvedValue({ data: undefined, error: new Error('boom') })
    const { result } = renderHook(() => useMyPlaylists(), createWrapper())

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(api.send).toHaveBeenCalledTimes(1)
  })
})
