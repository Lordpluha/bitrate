import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { getPlaySession } = vi.hoisted(() => ({ getPlaySession: vi.fn() }))
vi.mock('./playSessions', () => ({ getPlaySession }))

import { fetchRange } from './fetchRange'

const input = {
  trackId: 'track-1',
  bitrate: 192,
  expectedSize: 4096,
  range: [0, 611] as const,
  signal: new AbortController().signal,
}

describe('fetchRange', () => {
  const fetchMock = vi.fn()

  beforeEach(() => {
    fetchMock.mockReset().mockImplementation(async () => new Response('bytes', { status: 206 }))
    getPlaySession.mockReset().mockResolvedValue({ token: 'token-1' })
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => vi.unstubAllGlobals())

  const requested = () => fetchMock.mock.calls.map(([url]) => url)

  it('asks the API for the encrypted rendition when the player wants it', async () => {
    await fetchRange({ ...input, encrypted: true })

    expect(requested()).toEqual(['/api/v1/tracks/track-1/cmaf/192?t=token-1&encrypted=1'])
  })

  it('asks for the clear rendition otherwise', async () => {
    await fetchRange(input)

    expect(requested()).toEqual(['/api/v1/tracks/track-1/cmaf/192?t=token-1'])
  })

  it('keeps asking for the encrypted rendition after renewing a rejected session', async () => {
    fetchMock.mockImplementationOnce(async () => new Response(null, { status: 403 }))
    getPlaySession.mockResolvedValueOnce({ token: 'old' }).mockResolvedValueOnce({ token: 'new' })

    await fetchRange({ ...input, encrypted: true })

    expect(requested()).toEqual([
      '/api/v1/tracks/track-1/cmaf/192?t=old&encrypted=1',
      '/api/v1/tracks/track-1/cmaf/192?t=new&encrypted=1',
    ])
  })
})
