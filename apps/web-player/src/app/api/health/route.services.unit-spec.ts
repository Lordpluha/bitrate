import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GET } from './route'

const SUPPORT_MANIFEST = 'http://support-chat:8080/mfecp/manifest.json'
const NOTIFICATIONS_READY = 'http://notifications-service:3010/health/ready'

/** Answers each probed URL with its status; an unlisted URL refuses the connection. */
const answer = (statuses: Record<string, number>) => {
  const fetchMock = vi.fn(async (url: string) => {
    const status = statuses[url]
    if (!status) throw new TypeError('fetch failed')
    return new Response(null, { status })
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const report = async () => (await GET()).json()

describe('GET /api/health — support chat and notifications', () => {
  beforeEach(() => {
    vi.stubEnv('SUPPORT_CHAT_URL', 'http://support-chat:8080')
    vi.stubEnv('NOTIFICATIONS_SERVICE_URL', 'http://notifications-service:3010')
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('reports both up when the manifest is served and the service is ready', async () => {
    answer({ [SUPPORT_MANIFEST]: 200, [NOTIFICATIONS_READY]: 200 })

    expect(await report()).toMatchObject({
      supportChat: 'ok',
      notifications: 'ok',
    })
  })

  it('reports a service that answers "not ready" as degraded', async () => {
    answer({ [SUPPORT_MANIFEST]: 200, [NOTIFICATIONS_READY]: 503 })

    expect(await report()).toMatchObject({
      supportChat: 'ok',
      notifications: 'degraded',
    })
  })

  it('reports a missing manifest as degraded: the chat cannot load', async () => {
    answer({ [SUPPORT_MANIFEST]: 404, [NOTIFICATIONS_READY]: 200 })

    expect(await report()).toMatchObject({ supportChat: 'degraded' })
  })

  it('reports a service that cannot be reached as down, on its own', async () => {
    answer({ [SUPPORT_MANIFEST]: 200 })

    expect(await report()).toEqual({
      webArtists: 'down',
      supportChat: 'ok',
      notifications: 'down',
    })
  })

  it.each([undefined, ''])(
    'leaves out and never probes a service with the address %j',
    async (url) => {
      vi.stubEnv('SUPPORT_CHAT_URL', url)
      vi.stubEnv('NOTIFICATIONS_SERVICE_URL', url)
      const fetchMock = answer({ 'http://localhost:3002': 200 })

      expect(await report()).toEqual({ webArtists: 'ok' })
      expect(fetchMock).toHaveBeenCalledOnce()
    },
  )
})
