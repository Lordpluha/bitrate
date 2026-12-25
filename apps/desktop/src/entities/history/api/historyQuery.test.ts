import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchHistoryPage, historyQuery } from './historyQuery'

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

const answer = (data: unknown, status = 200): FetchResult => ({
  data,
  response: new Response(null, { status }),
})

describe('fetchHistoryPage', () => {
  it('asks the API for the requested page of twenty entries', async () => {
    api.GET.mockResolvedValue(answer({ data: [], total: 0, page: 3, limit: 20 }))
    await fetchHistoryPage(3)
    expect(api.GET).toHaveBeenCalledWith('/api/v1/history', {
      params: { query: { page: 3, limit: 20 } },
    })
  })

  it('returns the entries with their listen time and track', async () => {
    const page = { data: [entry], total: 1, page: 1, limit: 20 }
    api.GET.mockResolvedValue(answer(page))
    await expect(fetchHistoryPage(1)).resolves.toEqual(page)
  })

  it('rejects an entry without its listen time', async () => {
    const broken = { id: 'h1', track: entry.track }
    api.GET.mockResolvedValue(answer({ data: [broken], total: 1, page: 1, limit: 20 }))
    await expect(fetchHistoryPage(1)).rejects.toThrow()
  })

  it('fails when the API refuses', async () => {
    api.GET.mockResolvedValue(answer(undefined, 500))
    await expect(fetchHistoryPage(1)).rejects.toMatchObject({ status: 500 })
  })
})

describe('historyQuery', () => {
  const client = () => new QueryClient({ defaultOptions: { queries: { retry: false } } })

  it('keys each page under the history', () => {
    expect(historyQuery(4).queryKey).toEqual(['history', 4])
    expect(historyQuery().queryKey).toEqual(['history', 1])
  })

  it('loads the first page by default', async () => {
    const page = { data: [entry], total: 1, page: 1, limit: 20 }
    api.GET.mockResolvedValue(answer(page))
    await expect(client().fetchQuery(historyQuery())).resolves.toEqual(page)
    expect(api.GET).toHaveBeenCalledWith('/api/v1/history', {
      params: { query: { page: 1, limit: 20 } },
    })
  })

  it('loads the page it was made for', async () => {
    api.GET.mockResolvedValue(answer({ data: [], total: 0, page: 2, limit: 20 }))
    await client().fetchQuery(historyQuery(2))
    expect(api.GET).toHaveBeenCalledWith('/api/v1/history', {
      params: { query: { page: 2, limit: 20 } },
    })
  })
})
