import { act } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ DELETE: vi.fn(), GET: vi.fn(), POST: vi.fn() }))

vi.mock('@shared/api/client', () => ({ clientFetchClient: api }))

import { ApiRequestError } from '@shared/api/errors'
import {
  useAcceptFriendRequest,
  useCancelFriendRequest,
  useDeclineFriendRequest,
  useRemoveFriend,
  useSendFriendRequest,
} from './hooks'
import { answer, renderWithClient } from './hooks.fixtures'

beforeEach(() => {
  vi.clearAllMocks()
})

type FriendMutationCase = {
  errorMessage: string
  hook: () => { mutateAsync: (id: string) => Promise<unknown> }
  init: { params: { path: Record<string, string> } }
  method: 'DELETE' | 'POST'
  name: string
  path: string
}

const friendMutations: FriendMutationCase[] = [
  {
    errorMessage: 'Unable to send the friend request.',
    hook: useSendFriendRequest,
    init: { params: { path: { id: 'u1' } } },
    method: 'POST',
    name: 'useSendFriendRequest',
    path: '/api/v1/users/{id}/friend-request',
  },
  {
    errorMessage: 'Unable to accept the request.',
    hook: useAcceptFriendRequest,
    init: { params: { path: { id: 'u1' } } },
    method: 'POST',
    name: 'useAcceptFriendRequest',
    path: '/api/v1/friend-requests/{id}/accept',
  },
  {
    errorMessage: 'Unable to decline the request.',
    hook: useDeclineFriendRequest,
    init: { params: { path: { id: 'u1' } } },
    method: 'POST',
    name: 'useDeclineFriendRequest',
    path: '/api/v1/friend-requests/{id}/decline',
  },
  {
    errorMessage: 'Unable to cancel the request.',
    hook: useCancelFriendRequest,
    init: { params: { path: { id: 'u1' } } },
    method: 'DELETE',
    name: 'useCancelFriendRequest',
    path: '/api/v1/friend-requests/{id}',
  },
  {
    errorMessage: 'Unable to remove the friend.',
    hook: useRemoveFriend,
    init: { params: { path: { userId: 'u1' } } },
    method: 'DELETE',
    name: 'useRemoveFriend',
    path: '/api/v1/me/friends/{userId}',
  },
]

describe.each(friendMutations)(
  '$name',
  ({ errorMessage, hook, init, method, path }) => {
    beforeEach(() => {
      api[method].mockResolvedValue(answer(200, { status: 'pending' }))
    })

    it('calls its endpoint with the given id', async () => {
      const { result } = renderWithClient(hook)

      await act(() => result.current.mutateAsync('u1'))

      expect(api[method]).toHaveBeenCalledWith(path, init)
    })

    it('refreshes the friends lists and the notifications', async () => {
      const { client, result } = renderWithClient(hook)
      const invalidate = vi.spyOn(client, 'invalidateQueries')

      await act(() => result.current.mutateAsync('u1'))

      expect(invalidate).toHaveBeenCalledWith({ queryKey: ['friends'] })
      expect(invalidate).toHaveBeenCalledWith({ queryKey: ['me'] })
    })

    it('fails with the API status and gives the toast its message', async () => {
      api[method].mockResolvedValue(answer(409))
      const { client, result } = renderWithClient(hook)
      const invalidate = vi.spyOn(client, 'invalidateQueries')

      const error = await act(() =>
        result.current.mutateAsync('u1').catch((reason: unknown) => reason),
      )

      expect(error).toBeInstanceOf(ApiRequestError)
      expect(error).toMatchObject({ status: 409 })
      expect(invalidate).toHaveBeenCalledWith({ queryKey: ['friends'] })
      const [mutation] = client.getMutationCache().getAll()
      expect(mutation?.options.meta).toEqual({ errorMessage })
    })
  },
)

describe('useSendFriendRequest', () => {
  it('reports when the request made you friends at once', async () => {
    api.POST.mockResolvedValue(answer(200, { status: 'accepted' }))
    const { result } = renderWithClient(useSendFriendRequest)

    const outcome = await act(() => result.current.mutateAsync('u1'))

    expect(outcome).toEqual({ status: 'accepted' })
  })
})
