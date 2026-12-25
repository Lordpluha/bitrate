import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/shared/api/ApiError'
import { sessionQuery } from './sessionQuery'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  GET: vi.fn<(path: string) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

afterEach(() => api.GET.mockReset())

const me = { id: 'u1', username: 'ann', email: 'ann@example.com' }

const answer = (data: unknown, status = 200, error?: unknown): FetchResult => ({
  data,
  error,
  response: new Response(null, { status }),
})

/** Uses the query's own retry setting, so a retried failure would show as extra calls. */
const fetchSession = () => new QueryClient().fetchQuery(sessionQuery)

describe('sessionQuery', () => {
  it('is keyed as the current session', () => {
    expect(sessionQuery.queryKey).toEqual(['session', 'me'])
  })

  it('stays fresh until something invalidates it', () => {
    expect(sessionQuery.staleTime).toBe(Number.POSITIVE_INFINITY)
  })

  it('returns the signed-in listener', async () => {
    api.GET.mockResolvedValue(answer(me))
    await expect(fetchSession()).resolves.toEqual(me)
    expect(api.GET).toHaveBeenCalledWith('/api/v1/auth/me')
  })

  it('returns null when signed out', async () => {
    api.GET.mockResolvedValue(answer(undefined, 401, { message: 'Unauthorized' }))
    await expect(fetchSession()).resolves.toBeNull()
  })

  it('fails with the status when the API is down instead of signing out', async () => {
    api.GET.mockResolvedValue(answer(undefined, 503, { message: 'Down' }))
    const failure = fetchSession()
    await expect(failure).rejects.toBeInstanceOf(ApiError)
    await expect(failure).rejects.toMatchObject({ status: 503, message: 'Down' })
  })

  it('fails when a refusal still carries a body', async () => {
    api.GET.mockResolvedValue(answer(me, 500))
    await expect(fetchSession()).rejects.toMatchObject({ status: 500 })
  })

  it('fails when a successful answer has no listener', async () => {
    api.GET.mockResolvedValue(answer(undefined, 200))
    await expect(fetchSession()).rejects.toMatchObject({ status: 200 })
  })

  it('does not retry a failure', async () => {
    api.GET.mockResolvedValue(answer(undefined, 500))
    await expect(fetchSession()).rejects.toMatchObject({ status: 500 })
    expect(api.GET).toHaveBeenCalledTimes(1)
  })
})
