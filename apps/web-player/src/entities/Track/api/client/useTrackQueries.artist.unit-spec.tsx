import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiRequestError } from '@/shared/api/errors'
import {
  apiTrack,
  createWrapper,
  ok,
  page,
  refused,
} from './useTrackQueries.fixtures'

const api = vi.hoisted(() => ({ GET: vi.fn() }))

vi.mock('@/shared/api/client/fetchClient', () => ({ clientFetchClient: api }))

import { useArtistTopTracks, useArtistTracks } from './useTrackQueries'

const FIVE_MINUTES = 5 * 60_000

afterEach(() => {
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

describe('useArtistTopTracks', () => {
  it('asks for the artist top tracks with the default limit', async () => {
    api.GET.mockResolvedValue(ok({ data: [apiTrack('t1'), apiTrack('t2')] }))
    const { wrapper } = createWrapper()

    const { result } = renderHook(() => useArtistTopTracks('artist-1'), {
      wrapper,
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(api.GET).toHaveBeenCalledWith('/api/v1/artists/{id}/top-tracks', {
      params: { path: { id: 'artist-1' }, query: { limit: 10 } },
    })
    expect(result.current.data?.map((track) => track.id)).toEqual(['t1', 't2'])
  })

  it('passes a custom limit to the API', async () => {
    api.GET.mockResolvedValue(ok([apiTrack('t1')]))
    const { wrapper } = createWrapper()

    const { result } = renderHook(() => useArtistTopTracks('artist-2', 3), {
      wrapper,
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(api.GET).toHaveBeenCalledWith('/api/v1/artists/{id}/top-tracks', {
      params: { path: { id: 'artist-2' }, query: { limit: 3 } },
    })
  })

  it('fails with the API status when the request is refused', async () => {
    api.GET.mockResolvedValue(refused([apiTrack('t1')]))
    const { wrapper } = createWrapper()

    const { result } = renderHook(() => useArtistTopTracks('artist-1'), {
      wrapper,
    })

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error).toBeInstanceOf(ApiRequestError)
  })

  it('keeps the top tracks fresh for a few minutes', async () => {
    api.GET.mockResolvedValue(ok([apiTrack('t1')]))
    const { wrapper } = createWrapper()
    const { rerender, result } = renderHook(
      () => useArtistTopTracks('artist-1'),
      { wrapper },
    )
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + FIVE_MINUTES - 1_000)
    rerender()

    expect(result.current.isStale).toBe(false)
  })
})

describe('useArtistTracks', () => {
  it('returns every track of the artist', async () => {
    api.GET.mockResolvedValue(ok(page(['t1', 't2'], 1, 2)))
    const { wrapper } = createWrapper()

    const { result } = renderHook(() => useArtistTracks('artist-1'), {
      wrapper,
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.map((track) => track.id)).toEqual(['t1', 't2'])
    expect(api.GET).toHaveBeenCalledWith('/api/v1/tracks', {
      params: { query: { artistId: 'artist-1', limit: 100, page: 1 } },
    })
  })

  it('keeps the artist tracks fresh for a few minutes', async () => {
    api.GET.mockResolvedValue(ok(page(['t1'], 1, 1)))
    const { wrapper } = createWrapper()
    const { rerender, result } = renderHook(() => useArtistTracks('artist-1'), {
      wrapper,
    })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + FIVE_MINUTES - 1_000)
    rerender()

    expect(result.current.isStale).toBe(false)
  })
})
