import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ GET: vi.fn(), POST: vi.fn(), PUT: vi.fn() }))

vi.mock('@/shared/api/client', () => ({ clientFetchClient: api }))

import { apiQueryKeys } from '@/shared/api/queryKeys'
import { useSaveTastePicker } from './useSaveTastePicker'
import { useSkipTastePicker } from './useSkipTastePicker'
import { useTastePicker } from './useTastePicker'

const picker = {
  artists: [],
  followedArtistIds: [],
  genres: [],
  pickedGenreIds: [],
  status: 'PENDING',
}

const setup = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  return { invalidate, wrapper }
}

const invalidatedKeys = (invalidate: ReturnType<typeof setup>['invalidate']) =>
  invalidate.mock.calls.map(([filters]) => filters?.queryKey)

describe('taste picker hooks', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.GET.mockResolvedValue({
      data: picker,
      response: { ok: true, status: 200 },
    })
    api.PUT.mockResolvedValue({ response: { ok: true, status: 204 } })
    api.POST.mockResolvedValue({ response: { ok: true, status: 204 } })
  })

  it('asks for artists that follow the picked genres', async () => {
    const { wrapper } = setup()
    const { result } = renderHook(
      () => useTastePicker({ genres: ['rock', 'jazz'] }),
      { wrapper },
    )

    await waitFor(() => expect(result.current.data?.status).toBe('PENDING'))
    expect(api.GET).toHaveBeenCalledWith('/api/v1/me/taste/picker', {
      params: { query: { genres: 'rock,jazz' } },
    })
  })

  it('sends no genres before any are picked, and nothing while disabled', async () => {
    const { wrapper } = setup()
    renderHook(() => useTastePicker({ enabled: false }), { wrapper })
    expect(api.GET).not.toHaveBeenCalled()

    const { result } = renderHook(() => useTastePicker(), { wrapper })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(api.GET).toHaveBeenCalledWith('/api/v1/me/taste/picker', {
      params: { query: {} },
    })
  })

  it('saves picks, then refreshes the picker, the feed and followed artists', async () => {
    const { invalidate, wrapper } = setup()
    const { result } = renderHook(() => useSaveTastePicker(), { wrapper })

    await act(() =>
      result.current.mutateAsync({ artistIds: ['a1'], genreIds: ['g1'] }),
    )

    expect(api.PUT).toHaveBeenCalledWith('/api/v1/me/taste/picker', {
      body: { artistIds: ['a1'], genreIds: ['g1'] },
    })
    expect(invalidatedKeys(invalidate)).toEqual([
      apiQueryKeys.me.tastePickerAll,
      apiQueryKeys.discovery.feed,
      apiQueryKeys.artists.following,
    ])
  })

  it('fails a save the API refuses', async () => {
    api.PUT.mockResolvedValue({ response: { ok: false, status: 400 } })
    const { invalidate, wrapper } = setup()
    const { result } = renderHook(() => useSaveTastePicker(), { wrapper })

    await expect(
      act(() => result.current.mutateAsync({ artistIds: [], genreIds: [] })),
    ).rejects.toThrow()
    expect(invalidate).not.toHaveBeenCalled()
  })

  it('records a skip and refreshes the picker status', async () => {
    const { invalidate, wrapper } = setup()
    const { result } = renderHook(() => useSkipTastePicker(), { wrapper })

    await act(() => result.current.mutateAsync())

    expect(api.POST).toHaveBeenCalledWith('/api/v1/me/taste/picker/skip')
    expect(invalidatedKeys(invalidate)).toEqual([
      apiQueryKeys.me.tastePickerAll,
    ])
  })

  it('fails a skip the API refuses', async () => {
    api.POST.mockResolvedValue({ response: { ok: false, status: 500 } })
    const { wrapper } = setup()
    const { result } = renderHook(() => useSkipTastePicker(), { wrapper })

    await expect(act(() => result.current.mutateAsync())).rejects.toThrow()
  })
})
