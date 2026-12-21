import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { activityQuery } from './activityQuery'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  GET: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.GET.mockReset())

const activity = {
  user: { id: 'u2', username: 'ada', avatar: null },
  track: { id: 't1', title: 'Night Drive', cover: null, artistId: 'a1' },
  listenedAt: '2026-12-01T10:00:00.000Z',
}

const answer = (data: unknown, status = 200): FetchResult => ({
  data,
  response: new Response(null, { status }),
})

const load = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } }).fetchQuery(activityQuery)

describe('activityQuery', () => {
  it('asks for the latest thirty followed listeners', async () => {
    api.GET.mockResolvedValue(answer([]))
    await load()
    expect(api.GET).toHaveBeenCalledWith('/api/v1/users/me/following/activity', {
      params: { query: { limit: 30 } },
    })
  })

  it('returns what each followed listener played', async () => {
    api.GET.mockResolvedValue(answer([activity]))
    await expect(load()).resolves.toEqual([activity])
  })

  it('rejects an entry without its track', async () => {
    api.GET.mockResolvedValue(answer([{ ...activity, track: undefined }]))
    await expect(load()).rejects.toThrow()
  })

  it('fails with the API status when loading is refused', async () => {
    api.GET.mockResolvedValue(answer(undefined, 500))
    await expect(load()).rejects.toMatchObject({ status: 500 })
  })

  it('is cached under the activity key', () => {
    expect(activityQuery.queryKey).toEqual(['social', 'activity'])
  })
})
