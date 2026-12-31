import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { followingUsersQuery } from './followingUsersQuery'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  GET: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.GET.mockReset())

const userOf = (id: string) => ({ id, username: `user-${id}`, avatar: null })

const pageAnswer = (data: unknown[], total: number, page: number): FetchResult => ({
  data: { data, total, page, limit: 100 },
  response: new Response(null),
})

const load = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } }).fetchQuery(followingUsersQuery)

describe('followingUsersQuery', () => {
  it('asks for the first page of followed listeners at the full page size', async () => {
    api.GET.mockResolvedValue(pageAnswer([], 0, 1))
    await load()
    expect(api.GET).toHaveBeenCalledWith('/api/v1/users/me/following', {
      params: { query: { page: 1, limit: 100 } },
    })
  })

  it('collects every followed listener across pages', async () => {
    api.GET.mockResolvedValueOnce(pageAnswer([userOf('u1')], 2, 1))
    api.GET.mockResolvedValueOnce(pageAnswer([userOf('u2')], 2, 2))
    await expect(load()).resolves.toEqual([userOf('u1'), userOf('u2')])
    expect(api.GET).toHaveBeenLastCalledWith('/api/v1/users/me/following', {
      params: { query: { page: 2, limit: 100 } },
    })
  })

  it('rejects a listener without a username', async () => {
    api.GET.mockResolvedValue(pageAnswer([{ id: 'u1', avatar: null }], 1, 1))
    await expect(load()).rejects.toThrow()
  })

  it('fails with the API status when loading is refused', async () => {
    api.GET.mockResolvedValue({ response: new Response(null, { status: 500 }) })
    await expect(load()).rejects.toMatchObject({ status: 500 })
  })

  it('is cached under the following key', () => {
    expect(followingUsersQuery.queryKey).toEqual(['social', 'following'])
  })
})
