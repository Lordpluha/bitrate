import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { historyPagesQuery } from './historyPagesQuery'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  GET: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.GET.mockReset())

const entry = {
  id: 'h1',
  listenedAt: '2026-12-01T10:00:00.000Z',
  track: { id: 't1', title: 'Neon', artistId: 'ar1' },
}

type PageInfo = { page: number; limit: number; total: number }

const nextPageAfter = ({ page, limit, total }: PageInfo) => {
  const last = { data: [entry], page, limit, total }
  return historyPagesQuery.getNextPageParam(last, [last], page, [page])
}

describe('historyPagesQuery', () => {
  it('loads the first page of the history first', async () => {
    const page = { data: [entry], total: 1, page: 1, limit: 20 }
    api.GET.mockResolvedValue({ data: page, response: new Response(null) })
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const result = await client.fetchInfiniteQuery(historyPagesQuery)
    expect(api.GET).toHaveBeenCalledWith('/api/v1/history', {
      params: { query: { page: 1, limit: 20 } },
    })
    expect(result.pages).toEqual([page])
  })

  it('asks for the next page while entries remain', () => {
    expect(nextPageAfter({ page: 1, limit: 20, total: 41 })).toBe(2)
    expect(nextPageAfter({ page: 2, limit: 20, total: 41 })).toBe(3)
  })

  it('stops when the last page ends exactly at the total', () => {
    expect(nextPageAfter({ page: 2, limit: 20, total: 40 })).toBeUndefined()
  })

  it('stops when the last page already covers the total', () => {
    expect(nextPageAfter({ page: 1, limit: 20, total: 5 })).toBeUndefined()
  })

  it('keys the cache under the paged history', () => {
    expect(historyPagesQuery.queryKey).toEqual(['history', 'pages'])
  })
})
