import type { useMutation as useTanstackMutation } from '@tanstack/react-query'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

type LikeInit = { params: { path: { id: string } } }
type LikeOptions = Omit<
  Parameters<typeof useTanstackMutation<unknown, Error, LikeInit>>[0],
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
    useMutation: (method: string, path: string, options: LikeOptions) =>
      useMutation({
        ...options,
        mutationFn: async (init: LikeInit) => {
          const { data, error } = await api.send(method, path, init)
          if (error) throw error
          return data
        },
      }),
  }
})

import { apiQueryKeys } from '@shared/api/queryKeys'
import { playlistQueryKeys } from './playlistQuery'
import { useLikePlaylist, useUnlikePlaylist } from './usePlaylistLikeMutations'

const keys = {
  liked: apiQueryKeys.playlists.liked,
  mine: playlistQueryKeys.mine(),
  first: playlistQueryKeys.detail('playlist-1'),
  second: playlistQueryKeys.detail('playlist-2'),
}
const init = { params: { path: { id: 'playlist-1' } } } satisfies LikeInit

/** What a caller needs from either like hook. */
type LikeHook = () => { mutateAsync: (init: LikeInit) => Promise<unknown> }

const renderWithClient = (hook: LikeHook) => {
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

beforeEach(() => {
  vi.clearAllMocks()
})

describe.each([
  { hook: useLikePlaylist, method: 'post', name: 'useLikePlaylist' },
  { hook: useUnlikePlaylist, method: 'delete', name: 'useUnlikePlaylist' },
])('$name', ({ hook, method }) => {
  it('calls the like endpoint and refreshes the playlist and liked list', async () => {
    api.send.mockResolvedValue({ data: {}, error: undefined })
    const { invalidated, result } = renderWithClient(hook)

    await act(() => result.current.mutateAsync(init))

    expect(api.send).toHaveBeenCalledWith(
      method,
      '/api/v1/playlists/{id}/like',
      init,
    )
    expect(invalidated()).toEqual(['liked', 'first'])
  })

  it('names the toast and refreshes nothing when it fails', async () => {
    api.send.mockResolvedValue({ data: undefined, error: new Error('boom') })
    const { invalidated, meta, result } = renderWithClient(hook)

    const error = await act(() =>
      result.current.mutateAsync(init).catch((reason: unknown) => reason),
    )

    expect(error).toBeInstanceOf(Error)
    expect(meta()).toEqual({ errorMessage: 'Failed to update the playlist' })
    expect(invalidated()).toEqual([])
  })
})
