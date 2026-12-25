import { describe, expect, it, vi } from 'vitest'
import { playableAudioUrl } from './audioSource'

const URL = 'http://api.test/api/v1/artists/me/releases/r1/tracks/t1/audio'

function probeWith(...statuses: number[]) {
  const queue = [...statuses]
  return vi.fn(async () => new Response(null, { status: queue.shift() ?? 500 }))
}

describe('playableAudioUrl', () => {
  it('hands the master URL to the player when the session can read it', async () => {
    const probe = probeWith(206)
    const refresh = vi.fn(async () => true)

    await expect(playableAudioUrl(URL, { probe, refresh })).resolves.toBe(URL)
    // One byte is enough to prove access without streaming the whole master.
    expect(probe).toHaveBeenCalledWith(URL, {
      method: 'GET',
      headers: { Range: 'bytes=0-0' },
      credentials: 'include',
    })
    expect(refresh).not.toHaveBeenCalled()
  })

  it('renews an expired session once before handing the URL over', async () => {
    const probe = probeWith(401, 200)
    const refresh = vi.fn(async () => true)

    await expect(playableAudioUrl(URL, { probe, refresh })).resolves.toBe(URL)
    expect(refresh).toHaveBeenCalledOnce()
    expect(probe).toHaveBeenCalledTimes(2)
  })

  it('asks the artist to sign in again when the session cannot be renewed', async () => {
    const probe = probeWith(401)
    const refresh = vi.fn(async () => false)

    await expect(playableAudioUrl(URL, { probe, refresh })).rejects.toThrow(
      'media.player.sessionExpired',
    )
  })

  it('reports a master that is gone', async () => {
    await expect(
      playableAudioUrl(URL, { probe: probeWith(404), refresh: vi.fn() }),
    ).rejects.toThrow('media.player.gone')
  })

  it.each([500, 403])(
    'reports a failed check (%i) as retryable',
    async (status) => {
      await expect(
        playableAudioUrl(URL, { probe: probeWith(status), refresh: vi.fn() }),
      ).rejects.toThrow('media.player.failed')
    },
  )

  it('reports a network failure as retryable', async () => {
    const probe = vi.fn(async () => {
      throw new TypeError('Failed to fetch')
    })

    await expect(
      playableAudioUrl(URL, { probe, refresh: vi.fn() }),
    ).rejects.toThrow('media.player.failed')
  })

  it('asks the artist to sign in again when the renewed session is still refused', async () => {
    const probe = probeWith(401, 401)
    const refresh = vi.fn(async () => true)

    await expect(playableAudioUrl(URL, { probe, refresh })).rejects.toThrow(
      'media.player.sessionExpired',
    )
    expect(probe).toHaveBeenCalledTimes(2)
  })

  it.each([300, 199])(
    'reports a non-2xx answer (%i) as failed',
    async (status) => {
      const response = new Response(null, { status: 200 })
      Object.defineProperty(response, 'status', { value: status })
      const probe = vi.fn(async () => response)

      await expect(
        playableAudioUrl(URL, { probe, refresh: vi.fn() }),
      ).rejects.toThrow('media.player.failed')
    },
  )

  it('accepts the last success status', async () => {
    await expect(
      playableAudioUrl(URL, { probe: probeWith(299), refresh: vi.fn() }),
    ).resolves.toBe(URL)
  })

  it('keeps the network failure as the cause', async () => {
    const offline = new TypeError('Failed to fetch')
    const probe = vi.fn(async () => {
      throw offline
    })

    await expect(
      playableAudioUrl(URL, { probe, refresh: vi.fn() }),
    ).rejects.toMatchObject({ cause: offline })
  })
})
