import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))

import { getPlatformStats } from './getPlatformStats'

type FetchArgs = [input: string, init: RequestInit & { next?: object }]

const fetchMock = vi.fn<(...args: FetchArgs) => Promise<Response>>()

const large = { artists: 250, listeners: 12_000, tracks: 4_800 }

const respond = (body: unknown, status = 200) =>
  fetchMock.mockResolvedValue(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  )

describe('getPlatformStats', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock)
    vi.stubEnv('API_URL', 'http://api.internal:3000')
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
    fetchMock.mockReset()
  })

  it('returns the totals once they are large enough to show', async () => {
    respond(large)

    await expect(getPlatformStats()).resolves.toEqual(large)
  })

  it('asks the configured API, without a doubled slash, cached for five minutes', async () => {
    vi.stubEnv('API_URL', 'http://api.internal:3000/')
    respond(large)

    await getPlatformStats()

    expect(fetchMock).toHaveBeenCalledOnce()
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('http://api.internal:3000/api/v1/platform/stats')
    expect(init.next).toEqual({ revalidate: 300 })
    expect(init.signal).toBeInstanceOf(AbortSignal)
  })

  it('gives up without asking when no API is configured', async () => {
    vi.stubEnv('API_URL', undefined)

    await expect(getPlatformStats()).resolves.toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('gives up without asking when the API origin is empty', async () => {
    vi.stubEnv('API_URL', '')

    await expect(getPlatformStats()).resolves.toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('hides the totals when the API answers with an error', async () => {
    respond(large, 503)

    await expect(getPlatformStats()).resolves.toBeNull()
  })

  it('hides totals too small to help the hero', async () => {
    respond({ artists: 3, listeners: 12_000, tracks: 4_800 })

    await expect(getPlatformStats()).resolves.toBeNull()
  })

  it('hides an answer that is not three whole counts', async () => {
    respond({ artists: 'many' })

    await expect(getPlatformStats()).resolves.toBeNull()
  })

  it('hides the totals when the API cannot be reached', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'))

    await expect(getPlatformStats()).resolves.toBeNull()
  })
})
