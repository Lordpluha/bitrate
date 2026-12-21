import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { type FriendRequestDirection, friendRequestsQuery } from './friendRequestsQuery'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  GET: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.GET.mockReset())

const request = {
  id: 'r1',
  createdAt: '2026-12-01T10:00:00.000Z',
  user: { id: 'u2', username: 'ada', avatar: null },
}

const answer = (data: unknown, status = 200): FetchResult => ({
  data,
  response: new Response(null, { status }),
})

const load = (direction: FriendRequestDirection) =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } }).fetchQuery(
    friendRequestsQuery(direction),
  )

describe('friendRequestsQuery', () => {
  it.each<FriendRequestDirection>(['incoming', 'outgoing'])(
    'asks for the %s requests',
    async (direction) => {
      api.GET.mockResolvedValue(answer([]))
      await load(direction)
      expect(api.GET).toHaveBeenCalledWith('/api/v1/me/friend-requests', {
        params: { query: { direction } },
      })
    },
  )

  it('returns the pending requests', async () => {
    api.GET.mockResolvedValue(answer([request]))
    await expect(load('incoming')).resolves.toEqual([request])
  })

  it('rejects a request without its sender', async () => {
    api.GET.mockResolvedValue(answer([{ ...request, user: undefined }]))
    await expect(load('incoming')).rejects.toThrow()
  })

  it('fails with the API status when loading is refused', async () => {
    api.GET.mockResolvedValue(answer(undefined, 403))
    await expect(load('outgoing')).rejects.toMatchObject({ status: 403 })
  })

  it('keys the cache by direction', () => {
    expect(friendRequestsQuery('incoming').queryKey).toEqual(['social', 'requests', 'incoming'])
    expect(friendRequestsQuery('outgoing').queryKey).toEqual(['social', 'requests', 'outgoing'])
  })
})
