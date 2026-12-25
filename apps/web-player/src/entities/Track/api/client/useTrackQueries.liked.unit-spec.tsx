import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createWrapper, ok, page } from './useTrackQueries.fixtures'

const api = vi.hoisted(() => ({ GET: vi.fn() }))

vi.mock('@/shared/api/client/fetchClient', () => ({ clientFetchClient: api }))

import { useLikedTracks } from './useTrackQueries'

const ids = ['t1', 't2', 't3', 't4', 't5']

const idsOf = (tracks: { id: string }[] | undefined) =>
  tracks?.map((track) => track.id)

const renderLiked = (...args: Parameters<typeof useLikedTracks>) => {
  const { wrapper } = createWrapper()
  return renderHook(() => useLikedTracks(...args), { wrapper })
}

beforeEach(() => {
  api.GET.mockResolvedValue(ok(page(ids, 1, ids.length)))
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

describe('useLikedTracks', () => {
  it('loads the liked tracks by default and returns the first page', async () => {
    const { result } = renderLiked()

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(idsOf(result.current.data)).toEqual(ids)
  })

  it('returns only the tracks of the requested page', async () => {
    const { result } = renderLiked(2, 2)

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(idsOf(result.current.data)).toEqual(['t3', 't4'])
  })

  it('treats a page below one as the first page', async () => {
    const { result } = renderLiked(0, 2)

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(idsOf(result.current.data)).toEqual(['t1', 't2'])
  })

  it('returns a short last page', async () => {
    const { result } = renderLiked(3, 2)

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(idsOf(result.current.data)).toEqual(['t5'])
  })

  it('reports the selected page once it arrives', async () => {
    const onSuccess = vi.fn()
    const { result } = renderLiked(1, 2, onSuccess)

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1))
    expect(idsOf(onSuccess.mock.calls[0]?.[0])).toEqual(['t1', 't2'])
  })

  it('reports initial data without asking the API', () => {
    const onSuccess = vi.fn()
    renderLiked(1, 100, onSuccess, { initialData: [] })

    expect(onSuccess).toHaveBeenCalledWith([])
    expect(api.GET).not.toHaveBeenCalled()
  })

  it('asks nothing while disabled', async () => {
    const onSuccess = vi.fn()
    const { result } = renderLiked(1, 100, onSuccess, { enabled: false })

    await waitFor(() => expect(result.current.fetchStatus).toBe('idle'))
    expect(api.GET).not.toHaveBeenCalled()
    expect(onSuccess).not.toHaveBeenCalled()
  })

  it('keeps the liked tracks fresh for half a minute by default', async () => {
    const { rerender, result } = renderLiked()
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 20_000)
    rerender()

    expect(result.current.isStale).toBe(false)
  })

  it('honours a custom fresh time', async () => {
    const { rerender, result } = renderLiked(1, 100, undefined, {
      staleTime: 1_000,
    })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 20_000)
    rerender()

    expect(result.current.isStale).toBe(true)
  })
})
