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

import { fetchRenditionRange } from './hooks'

type Fragment = {
  range: readonly [number, number]
  expectedSize: number
  contentRange: string | null
  contentLength: string | null
}

const fetchFragment = ({
  range,
  expectedSize,
  contentRange,
  contentLength,
}: Fragment) => {
  const headers = new Headers()
  if (contentRange !== null) headers.set('Content-Range', contentRange)
  if (contentLength !== null) headers.set('Content-Length', contentLength)
  fetchWithAuthRefresh.mockResolvedValue(
    new Response(new Uint8Array(range[1] - range[0] + 1), {
      headers,
      status: 206,
    }),
  )
  return fetchRenditionRange({
    bitrate: 128,
    expectedSize,
    range,
    signal: new AbortController().signal,
    trackId: 'track-id',
  })
}

const short = (contentRange: string | null, contentLength = '3') =>
  fetchFragment({
    contentLength,
    contentRange,
    expectedSize: 10,
    range: [2, 4],
  })

describe('fetchRenditionRange Content-Range check', () => {
  beforeEach(() => {
    fetchWithAuthRefresh.mockReset()
    playSessionToken.mockReturnValue('token-1')
  })

  it.each([
    ['a missing header', null],
    ['an unparsable header', 'garbage'],
    ['a header with a prefix', 'xbytes 2-4/10'],
    ['a header with a suffix', 'bytes 2-4/10x'],
    ['a different start only', 'bytes 3-4/10'],
    ['a different end only', 'bytes 2-5/10'],
  ])('rejects %s', async (_name, contentRange) => {
    await expect(short(contentRange)).rejects.toThrow(/Content-Range/)
  })

  it('accepts the unit in any letter case', async () => {
    await expect(short('BYTES 2-4/10')).resolves.toHaveProperty('byteLength', 3)
  })

  it('accepts multi-digit offsets', async () => {
    const bytes = await fetchFragment({
      contentLength: '12',
      contentRange: 'bytes 12-23/40',
      expectedSize: 40,
      range: [12, 23],
    })

    expect(bytes.byteLength).toBe(12)
  })
})

describe('fetchRenditionRange Content-Length check', () => {
  beforeEach(() => {
    fetchWithAuthRefresh.mockReset()
    playSessionToken.mockReturnValue('token-1')
  })

  it.each([
    ['a length that disagrees with the range', '4'],
    ['a decimal length', '3.0'],
    ['a length with a prefix', 'x3'],
    ['a length with a suffix', '3x'],
  ])('rejects %s', async (_name, contentLength) => {
    await expect(short('bytes 2-4/10', contentLength)).rejects.toThrow(
      /Content-Length/,
    )
  })

  it('accepts a response without Content-Length', async () => {
    const bytes = await fetchFragment({
      contentLength: null,
      contentRange: 'bytes 2-4/10',
      expectedSize: 10,
      range: [2, 4],
    })

    expect(bytes.byteLength).toBe(3)
  })
})

describe('fetchRenditionRange unsatisfiable range', () => {
  beforeEach(() => {
    fetchWithAuthRefresh.mockReset()
  })

  it('reports a 416 as an unsatisfiable range, not a generic failure', async () => {
    fetchWithAuthRefresh.mockResolvedValue(new Response(null, { status: 416 }))

    await expect(
      fetchRenditionRange({
        bitrate: 128,
        expectedSize: 10,
        range: [2, 4],
        signal: new AbortController().signal,
        trackId: 'track-id',
      }),
    ).rejects.toThrow(/not satisfiable/)
  })
})
