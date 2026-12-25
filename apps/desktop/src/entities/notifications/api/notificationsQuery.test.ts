import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { notificationsQuery } from './notificationsQuery'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  GET: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.GET.mockReset())

const notification = {
  id: 'n1',
  type: 'FRIEND_REQUEST',
  title: 'Ada wants to be friends',
  body: null,
  payload: { requestId: 'r1' },
  readAt: null,
  createdAt: '2026-12-01T10:00:00.000Z',
}

const answer = (data: unknown, status = 200): FetchResult => ({
  data,
  response: new Response(null, { status }),
})

const load = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } }).fetchQuery(notificationsQuery)

describe('notificationsQuery', () => {
  it('asks for the first fifty notifications', async () => {
    api.GET.mockResolvedValue(answer({ data: [], unread: 0 }))
    await load()
    expect(api.GET).toHaveBeenCalledWith('/api/v1/me/notifications', {
      params: { query: { page: 1, limit: 50 } },
    })
  })

  it('returns the notifications with the unread count', async () => {
    const body = { data: [notification], unread: 1 }
    api.GET.mockResolvedValue(answer(body))
    await expect(load()).resolves.toEqual(body)
  })

  it('rejects a notification without a title', async () => {
    const broken = { ...notification, title: undefined }
    api.GET.mockResolvedValue(answer({ data: [broken], unread: 1 }))
    await expect(load()).rejects.toThrow()
  })

  it('rejects an answer without the unread count', async () => {
    api.GET.mockResolvedValue(answer({ data: [notification] }))
    await expect(load()).rejects.toThrow()
  })

  it('is cached under the notifications and refreshes every minute', () => {
    expect(notificationsQuery.queryKey).toEqual(['notifications'])
    expect(notificationsQuery.refetchInterval).toBe(60_000)
  })
})
