import { focusManager } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiRequestError } from '@/shared/api/errors'
import { createWrapper, ok, page, refused } from './useTrackQueries.fixtures'

const api = vi.hoisted(() => ({ GET: vi.fn() }))

vi.mock('@/shared/api/client/fetchClient', () => ({ clientFetchClient: api }))

import {
  useLikedTrackIds,
  useLikedTracks,
  useLikedTracksCount,
} from './useTrackQueries'

type LikedHook = () => { isError: boolean; isSuccess: boolean }

const hooks: [string, LikedHook][] = [
  ['useLikedTracks', () => useLikedTracks(1, 100, undefined, { staleTime: 0 })],
  ['useLikedTrackIds', () => useLikedTrackIds()],
  ['useLikedTracksCount', () => useLikedTracksCount()],
]

const refocus = () =>
  act(() => {
    focusManager.setFocused(false)
    focusManager.setFocused(true)
  })

afterEach(() => {
  focusManager.setFocused(undefined)
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

describe.each(hooks)('%s', (_name, useHook) => {
  it('does not refetch when the window regains focus', async () => {
    api.GET.mockResolvedValue(ok(page(['t1'], 1, 1)))
    const { wrapper } = createWrapper()
    const { result } = renderHook(useHook, { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 60_000)
    refocus()
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })

    expect(api.GET).toHaveBeenCalledTimes(1)
  })

  it('fails at once, without retrying, when the API refuses', async () => {
    api.GET.mockResolvedValue(refused(page(['t1'], 1, 1)))
    const { wrapper } = createWrapper()
    const { result } = renderHook(useHook, { wrapper })

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(api.GET).toHaveBeenCalledTimes(1)
  })
})

describe('useLikedTrackIds', () => {
  it('returns the set of liked track ids', async () => {
    api.GET.mockResolvedValue(ok(page(['t1', 't2'], 1, 2)))
    const { wrapper } = createWrapper()
    const { result } = renderHook(() => useLikedTrackIds(), { wrapper })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual(new Set(['t1', 't2']))
  })
})

describe('useLikedTracksCount', () => {
  it('counts the liked tracks by default', async () => {
    api.GET.mockResolvedValue(ok(page(['t1', 't2', 't3'], 1, 3)))
    const { wrapper } = createWrapper()
    const { result } = renderHook(() => useLikedTracksCount(), { wrapper })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toBe(3)
  })

  it('asks nothing while disabled', async () => {
    const { wrapper } = createWrapper()
    const { result } = renderHook(() => useLikedTracksCount(false), {
      wrapper,
    })

    await act(async () => {
      await Promise.resolve()
    })
    expect(result.current.fetchStatus).toBe('idle')
    expect(api.GET).not.toHaveBeenCalled()
  })

  it('keeps the count fresh for half a minute', async () => {
    api.GET.mockResolvedValue(ok(page(['t1'], 1, 1)))
    const { wrapper } = createWrapper()
    const { rerender, result } = renderHook(() => useLikedTracksCount(), {
      wrapper,
    })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 20_000)
    rerender()

    expect(result.current.isStale).toBe(false)
  })

  it('reports a refused request as an API error', async () => {
    api.GET.mockResolvedValue(refused(page(['t1'], 1, 1)))
    const { wrapper } = createWrapper()
    const { result } = renderHook(() => useLikedTracksCount(), { wrapper })

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error).toBeInstanceOf(ApiRequestError)
  })
})
