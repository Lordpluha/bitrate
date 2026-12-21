import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/shared/api/ApiError'
import { userByUsernameQuery } from './userByUsernameQuery'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  GET: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.GET.mockReset())

const ada = { id: 'u1', username: 'ada', avatar: null, description: 'Listens a lot' }

const answer = (data: unknown, status = 200): FetchResult => ({
  data,
  response: new Response(null, { status }),
})

const load = (username: string) =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } }).fetchQuery(
    userByUsernameQuery(username),
  )

describe('userByUsernameQuery', () => {
  it('asks for the listener by username', async () => {
    api.GET.mockResolvedValue(answer(ada))
    await load('ada')
    expect(api.GET).toHaveBeenCalledWith('/api/v1/users/username/{username}', {
      params: { path: { username: 'ada' } },
    })
  })

  it('returns the public profile', async () => {
    api.GET.mockResolvedValue(answer(ada))
    await expect(load('ada')).resolves.toEqual(ada)
  })

  it('treats a null body as not found', async () => {
    api.GET.mockResolvedValue(answer(null))
    const error = await load('ghost').catch((caught: unknown) => caught)
    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).isNotFound).toBe(true)
  })

  it('reports a 404 as not found', async () => {
    api.GET.mockResolvedValue(answer(undefined, 404))
    const error = await load('ghost').catch((caught: unknown) => caught)
    expect((error as ApiError).isNotFound).toBe(true)
  })

  it('is cached per username', () => {
    expect(userByUsernameQuery('ada').queryKey).toEqual(['social', 'user', 'ada'])
  })
})
