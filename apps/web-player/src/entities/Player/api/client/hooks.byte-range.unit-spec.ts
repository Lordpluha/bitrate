import { beforeEach, describe, expect, it, vi } from 'vitest'

const { fetchWithAuthRefresh } = vi.hoisted(() => ({
  fetchWithAuthRefresh: vi.fn(),
}))
const { openPlaySession, playSessionToken } = vi.hoisted(() => ({
  openPlaySession: vi.fn(),
  playSessionToken: vi.fn(() => 'token-1' as string | undefined),
}))

vi.mock('@shared/api/client', () => ({ fetchWithAuthRefresh }))
vi.mock('./playSessions', () => ({ openPlaySession, playSessionToken }))

import { fetchRenditionRange, getRenditionUrl } from './hooks'

type ByteWindow = { range: readonly [number, number]; expectedSize: number }

const fetchWindow = ({ range, expectedSize }: ByteWindow) =>
  fetchRenditionRange({
    bitrate: 128,
    expectedSize,
    range,
    signal: new AbortController().signal,
    trackId: 'track-id',
  })

/** The partial response a correct server sends for this window. */
const exactResponse = ({ range, expectedSize }: ByteWindow) => {
  const length = range[1] - range[0] + 1
  return new Response(new Uint8Array(length), {
    headers: {
      'Content-Length': String(length),
      'Content-Range': `bytes ${range[0]}-${range[1]}/${expectedSize}`,
    },
    status: 206,
  })
}

describe('fetchRenditionRange byte window validation', () => {
  beforeEach(() => {
    fetchWithAuthRefresh.mockReset()
    playSessionToken.mockReset()
    playSessionToken.mockReturnValue('token-1')
  })

  it.each<[string, ByteWindow]>([
    ['a fractional start', { expectedSize: 10, range: [1.5, 4] }],
    ['a fractional end', { expectedSize: 10, range: [2, 4.5] }],
    ['a fractional size', { expectedSize: 10.5, range: [2, 4] }],
    ['a negative start', { expectedSize: 10, range: [-1, 4] }],
    ['an end before the start', { expectedSize: 10, range: [4, 3] }],
    ['an end at the size', { expectedSize: 4, range: [2, 4] }],
    ['an end past the size', { expectedSize: 4, range: [2, 5] }],
  ])('refuses %s without asking the server', async (_name, window) => {
    fetchWithAuthRefresh.mockImplementation(async () => exactResponse(window))

    await expect(fetchWindow(window)).rejects.toBeInstanceOf(RangeError)
    expect(fetchWithAuthRefresh).not.toHaveBeenCalled()
  })

  it.each<[string, ByteWindow]>([
    ['the first byte of the file', { expectedSize: 10, range: [0, 0] }],
    ['a single byte', { expectedSize: 10, range: [4, 4] }],
    ['the last byte of the file', { expectedSize: 5, range: [2, 4] }],
  ])('fetches %s', async (_name, window) => {
    fetchWithAuthRefresh.mockResolvedValue(exactResponse(window))

    const bytes = await fetchWindow(window)

    expect(bytes.byteLength).toBe(window.range[1] - window.range[0] + 1)
  })

  it('asks for exactly the window, abortable by the caller', async () => {
    const window: ByteWindow = { expectedSize: 10, range: [2, 4] }
    const controller = new AbortController()
    fetchWithAuthRefresh.mockResolvedValue(exactResponse(window))

    await fetchRenditionRange({
      bitrate: 128,
      expectedSize: 10,
      range: [2, 4],
      signal: controller.signal,
      trackId: 'track-id',
    })

    expect(fetchWithAuthRefresh).toHaveBeenCalledWith(expect.any(String), {
      headers: { Range: 'bytes=2-4' },
      signal: controller.signal,
    })
  })
})

describe('getRenditionUrl session token', () => {
  beforeEach(() => {
    playSessionToken.mockReset()
  })

  it('takes the token of the requested track', () => {
    playSessionToken.mockImplementation((input?: { trackId?: string }) =>
      input?.trackId === 'track-id' ? 'own-token' : undefined,
    )

    expect(getRenditionUrl({ bitrate: 128, trackId: 'track-id' })).toMatch(
      /\?t=own-token$/,
    )
  })
})
