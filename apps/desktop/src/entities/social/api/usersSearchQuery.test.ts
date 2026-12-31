import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { usersSearchQuery } from './usersSearchQuery'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  GET: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.GET.mockReset())

const ada = { id: 'u1', username: 'ada', avatar: null }

const answer = (data: unknown, status = 200): FetchResult => ({
  data,
  response: new Response(null, { status }),
})

const load = (username: string) =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } }).fetchQuery(
    usersSearchQuery(username),
  )

describe('usersSearchQuery', () => {
  it('asks for the first twenty listeners matching the username', async () => {
    api.GET.mockResolvedValue(answer({ data: [], total: 0, page: 1, limit: 20 }))
    await load('ad')
    expect(api.GET).toHaveBeenCalledWith('/api/v1/users', {
      params: { query: { username: 'ad', page: 1, limit: 20 } },
    })
  })

  it('returns the matching listeners without the page wrapper', async () => {
    api.GET.mockResolvedValue(answer({ data: [ada], total: 1, page: 1, limit: 20 }))
    await expect(load('ad')).resolves.toEqual([ada])
  })

  it('fails when the search is refused', async () => {
    api.GET.mockResolvedValue(answer(undefined, 500))
    await expect(load('ad')).rejects.toThrow()
  })

  it('is cached per search text', () => {
    expect(usersSearchQuery('ad').queryKey).toEqual(['social', 'people', 'ad'])
  })

  it('does not search for an empty text', () => {
    expect(usersSearchQuery('').enabled).toBe(false)
  })

  it('searches once a single character is typed', () => {
    expect(usersSearchQuery('a').enabled).toBe(true)
  })

  it('keeps the previous results while the next search loads', () => {
    const previous = [ada]
    const keep = usersSearchQuery('ad').placeholderData
    expect(typeof keep === 'function' ? keep(previous, undefined) : keep).toBe(previous)
  })
})
