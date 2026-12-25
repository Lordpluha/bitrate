import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearPlaySessions, getPlaySession } from './playSessions'

type FetchResult = { data?: unknown; error?: unknown; response: Response }

const api = vi.hoisted(() => ({
  POST: vi.fn<(path: string, init: unknown) => Promise<FetchResult>>(),
}))

vi.mock('@/shared/api/apiClient', () => ({ apiClient: api }))

/** Unix seconds the fake clock stands at. */
const NOW = 1_800_000_000

const manifest = {
  version: 1,
  timescale: 48_000,
  durationTicks: 960_000,
  durationMs: 20_000,
  renditions: [
    { bitrate: 128, codec: 'mp4a.40.2', size: 4096, initRange: [0, 611], fragments: [] },
  ],
}

/** The API opens a session whose token is numbered by call, expiring `ttl` seconds from now. */
const stubSessions = (ttl: number) => {
  let calls = 0
  api.POST.mockImplementation(async () => {
    calls += 1
    return {
      data: { manifest, token: `token-${calls}`, expiresAt: NOW + ttl },
      response: new Response(null, { status: 201 }),
    }
  })
}

const refused: FetchResult = { response: new Response(null, { status: 500 }) }

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW * 1000 })
})

afterEach(() => {
  clearPlaySessions()
  api.POST.mockReset()
  vi.useRealTimers()
})

describe('getPlaySession', () => {
  it('opens a session for the track with the manifest the player reads', async () => {
    stubSessions(3600)
    const session = await getPlaySession('track/1')
    expect(api.POST).toHaveBeenCalledWith('/api/v1/tracks/{id}/play-sessions', {
      params: { path: { id: 'track/1' } },
      body: {},
    })
    expect(session.token).toBe('token-1')
    expect(session.expiresAt).toBe(NOW + 3600)
    expect(session.manifest.renditions[0]?.initRange).toEqual([0, 611])
    expect(session.manifest.renditions[0]?.encryption).toBeNull()
  })

  it('reuses a session well before its expiry', async () => {
    stubSessions(31)
    await getPlaySession('t1')
    const again = await getPlaySession('t1')
    expect(again.token).toBe('token-1')
    expect(api.POST).toHaveBeenCalledOnce()
  })

  it('opens a new session once the expiry is within thirty seconds', async () => {
    stubSessions(30)
    await getPlaySession('t1')
    const again = await getPlaySession('t1')
    expect(again.token).toBe('token-2')
  })

  it('opens a new session after the old one expired', async () => {
    stubSessions(3600)
    await getPlaySession('t1')
    vi.setSystemTime((NOW + 3600) * 1000)
    expect((await getPlaySession('t1')).token).toBe('token-2')
  })

  it('opens a new session when asked to renew a fresh one', async () => {
    stubSessions(3600)
    await getPlaySession('t1')
    expect((await getPlaySession('t1', true)).token).toBe('token-2')
  })

  it('keeps sessions apart per track', async () => {
    stubSessions(3600)
    await getPlaySession('t1')
    expect((await getPlaySession('t2')).token).toBe('token-2')
    expect((await getPlaySession('t1')).token).toBe('token-1')
  })

  it('shares one request between concurrent callers', async () => {
    stubSessions(3600)
    const [first, second] = await Promise.all([getPlaySession('t1'), getPlaySession('t1')])
    expect(first.token).toBe('token-1')
    expect(second.token).toBe('token-1')
    expect(api.POST).toHaveBeenCalledOnce()
  })

  it('fails when the API refuses to open a session', async () => {
    api.POST.mockResolvedValue(refused)
    await expect(getPlaySession('t1')).rejects.toMatchObject({ status: 500 })
  })

  it('opens again for a caller that waited on a failed attempt', async () => {
    api.POST.mockResolvedValueOnce(refused)
    const failing = getPlaySession('t1')
    const waiting = getPlaySession('t1')
    stubSessions(3600)
    await expect(failing).rejects.toMatchObject({ status: 500 })
    expect((await waiting).token).toBe('token-1')
  })
})

describe('clearPlaySessions', () => {
  it('forgets every session so the next request opens a new one', async () => {
    stubSessions(3600)
    await getPlaySession('t1')
    clearPlaySessions()
    expect((await getPlaySession('t1')).token).toBe('token-2')
  })
})
