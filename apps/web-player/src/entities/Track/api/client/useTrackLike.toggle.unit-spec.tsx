import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiQueryKeys } from '@/shared/api/queryKeys'

const api = vi.hoisted(() => ({ DELETE: vi.fn(), GET: vi.fn(), POST: vi.fn() }))
const success = vi.hoisted(() => vi.fn())

vi.mock('@/shared/api/client/fetchClient', () => ({ clientFetchClient: api }))
vi.mock('@bitrate/ui-react', () => ({ toast: { success } }))

import { useTrackLike } from './useTrackLike'
import { ok, page } from './useTrackQueries.fixtures'

const done = { data: undefined, response: { ok: true, status: 204 } }

type Setup = { liked?: string[]; trackId?: string }

const renderLike = ({ liked, trackId }: Setup) => {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Number.POSITIVE_INFINITY } },
  })
  if (liked) {
    client.setQueryData(
      apiQueryKeys.tracks.likedAll,
      liked.map((id) => ({ id })),
    )
  }
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return { client, ...renderHook(() => useTrackLike(trackId), { wrapper }) }
}

describe('useTrackLike toggle', () => {
  beforeEach(() => {
    /* a toggle confirms only after the liked list it invalidates has reloaded */
    api.GET.mockResolvedValue(ok(page([], 1, 0)))
    api.POST.mockResolvedValue(done)
    api.DELETE.mockResolvedValue(done)
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('likes a track that is not liked yet and confirms it', async () => {
    const { result } = renderLike({ liked: [], trackId: 't1' })

    act(() => result.current.toggleLike())

    await waitFor(() => expect(success).toHaveBeenCalledTimes(1))
    expect(api.POST).toHaveBeenCalledWith('/api/v1/tracks/{id}/like', {
      params: { path: { id: 't1' } },
    })
    expect(api.DELETE).not.toHaveBeenCalled()
  })

  it('removes a liked track from Liked Songs and confirms it', async () => {
    const { result } = renderLike({ liked: ['t1'], trackId: 't1' })

    act(() => result.current.toggleLike())

    await waitFor(() => expect(success).toHaveBeenCalledTimes(1))
    expect(api.DELETE).toHaveBeenCalledWith('/api/v1/tracks/{id}/like', {
      params: { path: { id: 't1' } },
    })
    expect(api.POST).not.toHaveBeenCalled()
  })

  it('does nothing without a track', async () => {
    const { result } = renderLike({ liked: [] })

    expect(result.current.isLiked).toBe(false)
    act(() => result.current.toggleLike())
    await act(async () => {
      await Promise.resolve()
    })

    expect(api.POST).not.toHaveBeenCalled()
    expect(api.DELETE).not.toHaveBeenCalled()
  })

  it('treats a track as not liked while the liked list is loading', () => {
    api.GET.mockReturnValue(new Promise(() => undefined))
    const { result } = renderLike({ trackId: 't1' })

    expect(result.current.isLiked).toBe(false)
  })

  it('is pending while a like is sent and ignores a second toggle', async () => {
    api.POST.mockReturnValue(new Promise(() => undefined))
    const { result } = renderLike({ liked: [], trackId: 't1' })

    act(() => result.current.toggleLike())
    await waitFor(() => expect(result.current.isPending).toBe(true))
    act(() => result.current.toggleLike())

    expect(api.POST).toHaveBeenCalledTimes(1)
    expect(api.DELETE).not.toHaveBeenCalled()
  })

  it('is pending while a like is removed', async () => {
    api.DELETE.mockReturnValue(new Promise(() => undefined))
    const { result } = renderLike({ liked: ['t1'], trackId: 't1' })

    act(() => result.current.toggleLike())

    await waitFor(() => expect(result.current.isPending).toBe(true))
  })

  it('follows the liked list when it changes', async () => {
    const { client, result } = renderLike({ liked: [], trackId: 't1' })

    act(() => {
      client.setQueryData(apiQueryKeys.tracks.likedAll, [{ id: 't1' }])
    })
    await waitFor(() => expect(result.current.isLiked).toBe(true))
    act(() => result.current.toggleLike())

    await waitFor(() => expect(api.DELETE).toHaveBeenCalledTimes(1))
    expect(api.POST).not.toHaveBeenCalled()
  })
})
