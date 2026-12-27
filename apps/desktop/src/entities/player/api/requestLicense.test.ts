import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { getPlaySession } = vi.hoisted(() => ({ getPlaySession: vi.fn() }))
vi.mock('./playSessions', () => ({ getPlaySession }))

import { ApiError } from '@/shared/api/ApiError'
import { requestLicense } from './requestLicense'

const message = new Uint8Array([1, 2, 3]).buffer
const signal = new AbortController().signal
const input = { trackId: 'track/1', message, signal }

describe('requestLicense', () => {
  const fetchMock = vi.fn()

  beforeEach(() => {
    fetchMock.mockReset().mockImplementation(async () => new Response('key', { status: 200 }))
    getPlaySession.mockReset().mockResolvedValue({ token: 'tok en' })
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => vi.unstubAllGlobals())

  it('posts the CDM message to the licence endpoint with the session token', async () => {
    await requestLicense(input)

    expect(getPlaySession).toHaveBeenCalledWith('track/1')
    expect(fetchMock).toHaveBeenCalledWith('/api/v1/tracks/track%2F1/license?t=tok%20en', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: message,
      signal,
    })
  })

  it('returns the licence bytes', async () => {
    const licence = await requestLicense(input)

    expect(new TextDecoder().decode(licence)).toBe('key')
  })

  it('reports a refused licence with its status', async () => {
    fetchMock.mockImplementation(async () => new Response(null, { status: 403 }))

    const failure = requestLicense(input)

    await expect(failure).rejects.toBeInstanceOf(ApiError)
    await expect(failure).rejects.toMatchObject({ status: 403 })
  })
})
