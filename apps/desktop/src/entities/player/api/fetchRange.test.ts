import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { getPlaySession } = vi.hoisted(() => ({ getPlaySession: vi.fn() }))
vi.mock('./playSessions', () => ({ getPlaySession }))

import { ApiError } from '@/shared/api/ApiError'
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

  it('asks for the fragment bytes with credentials and the caller signal', async () => {
    await fetchRange(input)

    expect(fetchMock).toHaveBeenCalledWith(expect.any(String), {
      credentials: 'include',
      headers: { Range: 'bytes=0-611' },
      signal: input.signal,
    })
  })

  it('returns the fragment bytes', async () => {
    const bytes = await fetchRange(input)

    expect(new TextDecoder().decode(bytes)).toBe('bytes')
  })

  it('uses the cached session first and renews it only after a rejected token', async () => {
    fetchMock.mockImplementationOnce(async () => new Response(null, { status: 401 }))

    await fetchRange(input)

    expect(getPlaySession.mock.calls).toEqual([
      ['track-1', false],
      ['track-1', true],
    ])
  })

  it('does not renew a session the API accepted', async () => {
    await fetchRange(input)

    expect(getPlaySession.mock.calls).toEqual([['track-1', false]])
  })

  it('reports a failed answer to the engine with its status', async () => {
    fetchMock.mockImplementation(async () => new Response(null, { status: 404 }))

    const failure = fetchRange(input)

    await expect(failure).rejects.toBeInstanceOf(ApiError)
    await expect(failure).rejects.toMatchObject({ status: 404 })
  })
})
