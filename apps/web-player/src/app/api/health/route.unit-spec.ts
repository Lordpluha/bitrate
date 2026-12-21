// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GET } from './route'

const respondWith = (status: number) =>
  vi.fn(async () => new Response(null, { status }))

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('GET /api/health', () => {
  it('reports the portal up when it answers, without caching the answer', async () => {
    vi.stubGlobal('fetch', respondWith(200))

    const res = await GET()

    expect(await res.json()).toEqual({ webArtists: 'ok' })
    expect(res.headers.get('Cache-Control')).toBe('no-store')
  })

  it('counts a redirect or a client error as the portal answering', async () => {
    vi.stubGlobal('fetch', respondWith(302))
    expect(await (await GET()).json()).toEqual({ webArtists: 'ok' })

    vi.stubGlobal('fetch', respondWith(499))
    expect(await (await GET()).json()).toEqual({ webArtists: 'ok' })
  })

  it('reports the portal down on a server error', async () => {
    vi.stubGlobal('fetch', respondWith(500))
    expect(await (await GET()).json()).toEqual({ webArtists: 'down' })

    vi.stubGlobal('fetch', respondWith(503))
    expect(await (await GET()).json()).toEqual({ webArtists: 'down' })
  })

  it('reports the portal down when it cannot be reached', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('fetch failed')
      }),
    )

    expect(await (await GET()).json()).toEqual({ webArtists: 'down' })
  })

  it('probes the configured portal fresh, without following redirects, with a timeout', async () => {
    const fetchMock = respondWith(200)
    vi.stubGlobal('fetch', fetchMock)
    vi.stubEnv('WEB_ARTISTS_URL', 'http://web-artists:3002')

    await GET()

    expect(fetchMock).toHaveBeenCalledWith('http://web-artists:3002', {
      cache: 'no-store',
      redirect: 'manual',
      signal: expect.any(AbortSignal),
    })
  })

  it('probes the local portal when none is configured', async () => {
    const fetchMock = respondWith(200)
    vi.stubGlobal('fetch', fetchMock)
    vi.stubEnv('WEB_ARTISTS_URL', undefined)

    await GET()

    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:3002',
      expect.anything(),
    )
  })
})
