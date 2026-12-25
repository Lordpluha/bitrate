import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))

import { findUsernameByUserId } from './UserApi.server'

const fetchMock = vi.fn<typeof fetch>()

const user = {
  avatar: null,
  createdAt: '2026-11-01T00:00:00.000Z',
  description: null,
  id: 'u 1',
  updatedAt: '2026-11-01T00:00:00.000Z',
  username: 'maya',
}

const answer = (status: number, body: string | null = null) =>
  fetchMock.mockResolvedValue(new Response(body, { status }))

describe('findUsernameByUserId', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock)
    vi.stubEnv('API_URL', 'https://api.test')
  })

  afterEach(() => {
    fetchMock.mockReset()
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('reads the current username without caching it', async () => {
    answer(200, JSON.stringify(user))

    await expect(findUsernameByUserId('u 1')).resolves.toBe('maya')
    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(String(url)).toBe('https://api.test/api/v1/users/u%201')
    expect(init).toEqual({ cache: 'no-store' })
  })

  it('throws on a server failure so the page can retry', async () => {
    answer(500)

    await expect(findUsernameByUserId('u1')).rejects.toThrow(
      'User lookup failed with status 500',
    )
  })

  it('answers null for a missing user', async () => {
    answer(404)

    await expect(findUsernameByUserId('u1')).resolves.toBeNull()
  })

  it('answers null for a client error just below the server range', async () => {
    answer(499)

    await expect(findUsernameByUserId('u1')).resolves.toBeNull()
  })

  it('answers null for an empty body', async () => {
    answer(200, '')

    await expect(findUsernameByUserId('u1')).resolves.toBeNull()
  })

  it('answers null for a body that is not a user', async () => {
    answer(200, JSON.stringify({ id: 'u1' }))

    await expect(findUsernameByUserId('u1')).resolves.toBeNull()
  })
})
