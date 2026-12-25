import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  DELETE: vi.fn(),
  POST: vi.fn(),
  PUT: vi.fn(),
}))

vi.mock('@shared/api/client', () => ({
  clientFetchClient: api,
  queryOptions: (method: string, path: string, init: unknown) => ({
    queryKey: [method, path, init],
  }),
}))

import { ApiRequestError } from '@shared/api/errors'
import { playlistQueryKeys } from './playlistQuery'
import {
  useCreatePlaylist,
  useDeletePlaylist,
  useUpdatePlaylist,
} from './usePlaylistCrudMutations'

const ok = new Response(null, { status: 200 })
const failed = new Response(null, { status: 500 })
const playlist = { id: 'playlist-1', title: 'Focus' }
const keys = {
  list: [...playlistQueryKeys.lists, {}],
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
  const cached = () =>
    Object.entries(keys)
      .filter(([, key]) => client.getQueryState(key) !== undefined)
      .map(([name]) => name)
  const meta = () => client.getMutationCache().getAll()[0]?.options.meta
  return { cached, invalidated, meta, result }
}

const rejection = (promise: Promise<unknown>) =>
  act(() => promise.catch((reason: unknown) => reason))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('useCreatePlaylist', () => {
  it('posts the payload, returns the playlist and refreshes lists', async () => {
    api.POST.mockResolvedValue({ data: playlist, response: ok })
    const { invalidated, meta, result } = renderWithClient(useCreatePlaylist)

    const created = await act(() =>
      result.current.mutateAsync({ title: 'Focus' }),
    )

    expect(api.POST).toHaveBeenCalledWith('/api/v1/playlists', {
      body: { title: 'Focus' },
    })
    expect(created).toEqual(playlist)
    expect(invalidated()).toEqual(['list', 'mine'])
    expect(meta()).toEqual({ errorMessage: 'Failed to create playlist' })
  })

  it('rejects with the response status when the API fails', async () => {
    api.POST.mockResolvedValue({ data: playlist, response: failed })
    const { invalidated, result } = renderWithClient(useCreatePlaylist)

    const error = await rejection(result.current.mutateAsync({ title: 'X' }))

    expect(error).toBeInstanceOf(ApiRequestError)
    expect(error).toMatchObject({ status: 500 })
    expect(invalidated()).toEqual([])
  })

  it('rejects with 502 when the response is empty', async () => {
    api.POST.mockResolvedValue({ data: undefined, response: ok })
    const { result } = renderWithClient(useCreatePlaylist)

    const error = await rejection(result.current.mutateAsync({ title: 'X' }))

    expect(error).toBeInstanceOf(ApiRequestError)
    expect(error).toMatchObject({ status: 502 })
  })
})

describe('useUpdatePlaylist', () => {
  const variables = { playlistId: 'playlist-1', body: { title: 'Renamed' } }

  it('puts the body to the playlist and refreshes it and the lists', async () => {
    api.PUT.mockResolvedValue({ data: playlist, response: ok })
    const { invalidated, meta, result } = renderWithClient(useUpdatePlaylist)

    const updated = await act(() => result.current.mutateAsync(variables))

    expect(api.PUT).toHaveBeenCalledWith('/api/v1/playlists/{id}', {
      body: { title: 'Renamed' },
      params: { path: { id: 'playlist-1' } },
    })
    expect(updated).toEqual(playlist)
    expect(invalidated()).toEqual(['list', 'mine', 'first'])
    expect(meta()).toEqual({ errorMessage: 'Failed to update playlist' })
  })

  it('rejects with the response status when the API fails', async () => {
    api.PUT.mockResolvedValue({ data: playlist, response: failed })
    const { invalidated, result } = renderWithClient(useUpdatePlaylist)

    const error = await rejection(result.current.mutateAsync(variables))

    expect(error).toMatchObject({ status: 500 })
    expect(invalidated()).toEqual([])
  })

  it('rejects with 502 when the response is empty', async () => {
    api.PUT.mockResolvedValue({ data: undefined, response: ok })
    const { result } = renderWithClient(useUpdatePlaylist)

    const error = await rejection(result.current.mutateAsync(variables))

    expect(error).toBeInstanceOf(ApiRequestError)
    expect(error).toMatchObject({ status: 502 })
  })
})

describe('useDeletePlaylist', () => {
  it('deletes the playlist, drops its detail and refreshes lists', async () => {
    api.DELETE.mockResolvedValue({ response: ok })
    const { cached, invalidated, meta, result } =
      renderWithClient(useDeletePlaylist)

    await act(() => result.current.mutateAsync('playlist-1'))

    expect(api.DELETE).toHaveBeenCalledWith('/api/v1/playlists/{id}', {
      params: { path: { id: 'playlist-1' } },
    })
    expect(cached()).toEqual(['list', 'mine', 'second'])
    expect(invalidated()).toEqual(['list', 'mine'])
    expect(meta()).toEqual({ errorMessage: 'Failed to delete playlist' })
  })

  it('rejects and keeps the cache when the API fails', async () => {
    api.DELETE.mockResolvedValue({ response: failed })
    const { cached, result } = renderWithClient(useDeletePlaylist)

    const error = await rejection(result.current.mutateAsync('playlist-1'))

    expect(error).toMatchObject({ status: 500 })
    expect(cached()).toEqual(['list', 'mine', 'first', 'second'])
  })
})
