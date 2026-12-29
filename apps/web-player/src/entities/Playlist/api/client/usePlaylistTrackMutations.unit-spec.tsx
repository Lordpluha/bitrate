import type { useMutation as useTanstackMutation } from '@tanstack/react-query'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

type TrackInit = { params: { path: { id: string } } }
type TrackOptions = Omit<
  Parameters<typeof useTanstackMutation<unknown, Error, TrackInit>>[0],
  'mutationFn'
>

const api = vi.hoisted(() => ({ send: vi.fn() }))

/** Stands in for openapi-react-query: sends the request and throws its error. */
vi.mock('@shared/api/client', async () => {
  const { useMutation } = await import('@tanstack/react-query')
  return {
    queryOptions: (method: string, path: string, init: unknown) => ({
      queryKey: [method, path, init],
    }),
    useMutation: (method: string, path: string, options: TrackOptions) =>
      useMutation({
        ...options,
        mutationFn: async (init: TrackInit) => {
          const { data, error } = await api.send(method, path, init)
          if (error) throw error
          return data
        },
      }),
  }
})

import { playlistQueryKeys } from './playlistQuery'
import {
  useAddTracksToPlaylist,
  useRemoveTrackFromPlaylist,
} from './usePlaylistTrackMutations'

const keys = {
  mine: playlistQueryKeys.mine(),
  first: playlistQueryKeys.detail('playlist-1'),
  second: playlistQueryKeys.detail('playlist-2'),
}

const renderWithClient = <TResult,>(hook: () => TResult) => {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })
  for (const key of Object.values(keys)) client.setQueryData(key, { ok: true })
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  const { result } = renderHook(hook, { wrapper })
  const invalidated = () =>
    Object.entries(keys)
      .filter(([, key]) => client.getQueryState(key)?.isInvalidated)
      .map(([name]) => name)
  const meta = () => client.getMutationCache().getAll()[0]?.options.meta
  return { invalidated, meta, result }
}

const addInit = {
  body: { trackIds: ['track-1'] },
  params: { path: { id: 'playlist-1' } },
}
const removeInit = {
  params: { path: { id: 'playlist-1', trackId: 'track-1' } },
}

const renderAdd = () => {
  const rendered = renderWithClient(useAddTracksToPlaylist)
  return {
    ...rendered,
    mutate: () => rendered.result.current.mutateAsync(addInit),
  }
}

const renderRemove = () => {
  const rendered = renderWithClient(useRemoveTrackFromPlaylist)
  return {
    ...rendered,
    mutate: () => rendered.result.current.mutateAsync(removeInit),
  }
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe.each([
  {
    errorMessage: 'Failed to add track to playlist',
    init: addInit,
    method: 'post',
    name: 'useAddTracksToPlaylist',
    path: '/api/v1/playlists/{id}/tracks',
    render: renderAdd,
  },
  {
    errorMessage: 'Failed to remove track from playlist',
    init: removeInit,
    method: 'delete',
    name: 'useRemoveTrackFromPlaylist',
    path: '/api/v1/playlists/{id}/tracks/{trackId}',
    render: renderRemove,
  },
])('$name', ({ errorMessage, init, method, path, render }) => {
  it('calls the endpoint and refreshes my playlists and that playlist', async () => {
    api.send.mockResolvedValue({ data: {}, error: undefined })
    const { invalidated, mutate } = render()

    await act(() => mutate())

    expect(api.send).toHaveBeenCalledWith(method, path, init)
    expect(invalidated()).toEqual(['mine', 'first'])
  })

  it('names the toast and refreshes nothing when it fails', async () => {
    api.send.mockResolvedValue({ data: undefined, error: new Error('boom') })
    const { invalidated, meta, mutate } = render()

    const error = await act(() => mutate().catch((reason: unknown) => reason))

    expect(error).toBeInstanceOf(Error)
    expect(meta()).toEqual({ errorMessage })
    expect(invalidated()).toEqual([])
  })
})
