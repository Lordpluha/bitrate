import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { friendsQuery } from './friendsQuery'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  GET: vi.fn<(path: string) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.GET.mockReset())

const friend = {
  friendsSince: '2026-11-01T10:00:00.000Z',
  user: { id: 'u2', username: 'ada', avatar: null },
  presence: { status: 'online', lastActiveAt: null, nowPlaying: null },
}

const answer = (data: unknown, status = 200): FetchResult => ({
  data,
  response: new Response(null, { status }),
})

const load = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } }).fetchQuery(friendsQuery)

describe('friendsQuery', () => {
  it("loads the listener's friends", async () => {
    api.GET.mockResolvedValue(answer([friend]))
    await expect(load()).resolves.toEqual([friend])
    expect(api.GET).toHaveBeenCalledWith('/api/v1/me/friends')
  })

  it('rejects a friend with an unknown presence status', async () => {
    api.GET.mockResolvedValue(answer([{ ...friend, presence: { status: 'busy' } }]))
    await expect(load()).rejects.toThrow()
  })

  it('fails with the API status when loading is refused', async () => {
    api.GET.mockResolvedValue(answer(undefined, 500))
    await expect(load()).rejects.toMatchObject({ status: 500 })
  })

  it('is cached under the friends key and refreshes presence every thirty seconds', () => {
    expect(friendsQuery.queryKey).toEqual(['social', 'friends'])
    expect(friendsQuery.refetchInterval).toBe(30_000)
  })
})
