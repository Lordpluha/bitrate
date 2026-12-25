import {
  type Mutation,
  MutationCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ DELETE: vi.fn(), POST: vi.fn() }))

vi.mock('@/shared/api/client/fetchClient', () => ({ clientFetchClient: api }))

import { useLikeTrack, useUnlikeTrack } from './useTrackLikeMutations'

type AnyMutation = Mutation<unknown, unknown, unknown>

const variables = { params: { path: { id: 't1' } } }

const setup = () => {
  const failed: AnyMutation[] = []
  const client = new QueryClient({
    mutationCache: new MutationCache({
      onError: (_error, _variables, _onMutateResult, mutation) => {
        failed.push(mutation)
      },
    }),
  })
  const invalidate = vi.spyOn(client, 'invalidateQueries')
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return { failed, invalidate, wrapper }
}

const hooks = [
  { method: api.POST, name: 'useLikeTrack', useHook: useLikeTrack },
  { method: api.DELETE, name: 'useUnlikeTrack', useHook: useUnlikeTrack },
]

describe.each(hooks)('$name', ({ method, useHook }) => {
  beforeEach(() => {
    method.mockResolvedValue({
      data: undefined,
      response: { ok: true, status: 204 },
    })
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('refreshes Liked Songs and the track after it succeeds', async () => {
    const { invalidate, wrapper } = setup()
    const { result } = renderHook(() => useHook(), { wrapper })

    await act(() => result.current.mutateAsync(variables))

    expect(method).toHaveBeenCalledWith('/api/v1/tracks/{id}/like', variables)
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: ['tracks', 'liked', 'all'],
    })
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: ['get', '/api/v1/tracks/{id}', variables],
    })
  })

  it('gives the error toast a Liked Songs message when it fails', async () => {
    method.mockResolvedValue({
      error: { message: 'boom' },
      response: { ok: false, status: 500 },
    })
    const { failed, invalidate, wrapper } = setup()
    const { result } = renderHook(() => useHook(), { wrapper })

    act(() => result.current.mutate(variables))

    await waitFor(() => expect(failed).toHaveLength(1))
    expect(failed[0]?.meta?.errorMessage).toBe('Unable to update Liked Songs.')
    expect(invalidate).not.toHaveBeenCalled()
  })
})
