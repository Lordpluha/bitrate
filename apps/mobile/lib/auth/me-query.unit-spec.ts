import { QueryClient } from '@tanstack/react-query'

import { api } from '@/lib/api/client'

import { ME_QUERY_KEY, meQuery } from './me-query'

jest.mock('@/lib/api/client', () => ({ api: { GET: jest.fn() } }))

const user = { id: 'u1', username: 'maya', email: 'maya@test.dev' }

function respondWith(status: number, data?: object) {
  jest.mocked(api.GET).mockResolvedValue({ data, response: new Response(null, { status }) } as never)
}

describe('meQuery', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    queryClient = new QueryClient()
  })

  afterEach(() => {
    queryClient.clear()
    jest.mocked(api.GET).mockReset()
  })

  it('is cached under the auth key for five minutes', () => {
    expect(meQuery.queryKey).toEqual(['auth', 'me'])
    expect(meQuery.queryKey).toBe(ME_QUERY_KEY)
    expect(meQuery.staleTime).toBe(300_000)
  })

  it('loads the signed-in user', async () => {
    respondWith(200, user)
    await expect(queryClient.fetchQuery(meQuery)).resolves.toEqual(user)
    expect(api.GET).toHaveBeenCalledWith('/api/v1/auth/me')
  })

  it('answers null when there is no session', async () => {
    respondWith(401, { message: 'Unauthorized' })
    await expect(queryClient.fetchQuery(meQuery)).resolves.toBeNull()
  })

  it('answers null for a successful response without a body', async () => {
    respondWith(204)
    await expect(queryClient.fetchQuery(meQuery)).resolves.toBeNull()
  })

  it('fails with the status of any other error', async () => {
    respondWith(500, { message: 'Internal error' })
    await expect(queryClient.fetchQuery(meQuery)).rejects.toMatchObject({ status: 500 })
  })
})
