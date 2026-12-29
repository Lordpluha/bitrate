import { afterEach, describe, expect, it, vi } from 'vitest'
import { refreshSession } from './refreshSession'

afterEach(() => vi.restoreAllMocks())

describe('refreshSession', () => {
  it('posts to the refresh endpoint with the session cookies', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async () => new Response(null, { status: 200 }))
    expect(await refreshSession()).toBe(true)
    expect(fetchSpy).toHaveBeenCalledWith('/api/v1/auth/refresh', {
      method: 'POST',
      credentials: 'include',
    })
  })

  it('resolves false when the API refuses the refresh', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      async () => new Response(null, { status: 401 }),
    )
    expect(await refreshSession()).toBe(false)
  })

  it('resolves false, not undefined, when the network fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))
    expect(await refreshSession()).toBe(false)
  })

  it('starts a new refresh once the previous one settled', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async () => new Response(null, { status: 200 }))
    await refreshSession()
    await refreshSession()
    expect(fetchSpy).toHaveBeenCalledTimes(2)
  })
})
