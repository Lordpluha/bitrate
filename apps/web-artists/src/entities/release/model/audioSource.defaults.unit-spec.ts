import { afterEach, describe, expect, it, vi } from 'vitest'
import { playableAudioUrl } from './audioSource'

const refresh = vi.hoisted(() => vi.fn<() => Promise<boolean>>())
vi.mock('@shared/api', () => ({ refreshToken: refresh }))

const URL = 'http://api.test/api/v1/artists/me/releases/r1/tracks/t1/audio'

afterEach(() => {
  vi.unstubAllGlobals()
  refresh.mockReset()
})

describe('playableAudioUrl without injected dependencies', () => {
  it('probes the master with fetch and renews the session through the API', async () => {
    const statuses = [401, 206]
    const fetchMock = vi.fn(
      async (_url: string, _init: RequestInit) =>
        new Response(null, { status: statuses.shift() ?? 500 }),
    )
    vi.stubGlobal('fetch', fetchMock)
    refresh.mockResolvedValue(true)

    await expect(playableAudioUrl(URL)).resolves.toBe(URL)
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(fetchMock).toHaveBeenCalledWith(
      URL,
      expect.objectContaining({ method: 'GET' }),
    )
    expect(refresh).toHaveBeenCalledOnce()
  })
})
