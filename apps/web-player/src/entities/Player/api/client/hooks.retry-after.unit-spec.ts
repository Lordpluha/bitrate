import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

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

const partial = () =>
  new Response(new Uint8Array([1, 2, 3]), {
    headers: { 'Content-Length': '3', 'Content-Range': 'bytes 2-4/10' },
    status: 206,
  })

const paced = (retryAfter: string) =>
  new Response(null, { headers: { 'Retry-After': retryAfter }, status: 429 })

const fetchRange = (signal = new AbortController().signal) =>
  fetchRenditionRange({
    bitrate: 128,
    expectedSize: 10,
    range: [2, 4],
    signal,
    trackId: 'track-id',
  })

/**
 * Asserts the fragment waits exactly `ms` after a 429 before asking again: one
 * millisecond earlier it has not retried, at `ms` it has and succeeds.
 */
const expectWait = async (first: Response, ms: number) => {
  fetchWithAuthRefresh
    .mockResolvedValueOnce(first)
    .mockResolvedValueOnce(partial())
  const pending = fetchRange()
  if (ms > 0) {
    await vi.advanceTimersByTimeAsync(ms - 1)
    expect(fetchWithAuthRefresh).toHaveBeenCalledTimes(1)
  }
  await vi.advanceTimersByTimeAsync(1)
  expect(fetchWithAuthRefresh).toHaveBeenCalledTimes(2)
  await expect(pending).resolves.toBeInstanceOf(ArrayBuffer)
}

describe('fetchRenditionRange Retry-After pacing', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))
    fetchWithAuthRefresh.mockReset()
    playSessionToken.mockReturnValue('token-1')
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('waits the number of seconds the server asks for', async () => {
    await expectWait(paced('2'), 2000)
  })

  it('does not wait for a zero written as an exponent', async () => {
    await expectWait(paced('0e0'), 0)
  })

  it('waits the default second for an empty header', async () => {
    await expectWait(paced(''), 1000)
  })

  it('waits the default second for a whitespace-only header', async () => {
    const response = paced('1')
    vi.spyOn(response.headers, 'get').mockReturnValue('   ')

    await expectWait(response, 1000)
  })

  it('waits the default second for a negative number', async () => {
    await expectWait(paced('-1e3'), 1000)
  })

  it('waits the default second for an infinite number', async () => {
    await expectWait(paced('Infinity'), 1000)
  })

  it('waits the default second for a value that is neither seconds nor a date', async () => {
    await expectWait(paced('soon'), 1000)
  })

  it('waits until an HTTP date in the future', async () => {
    const at = new Date(Date.now() + 3000).toUTCString()

    await expectWait(paced(at), 3000)
  })

  it('does not wait for an HTTP date in the past', async () => {
    const at = new Date(Date.now() - 3000).toUTCString()

    await expectWait(paced(at), 0)
  })

  it('stops waiting with the abort reason when the fragment is aborted', async () => {
    fetchWithAuthRefresh.mockResolvedValueOnce(paced('5'))
    const controller = new AbortController()
    const pending = fetchRange(controller.signal)
    const settled = pending.catch((error: unknown) => error)

    await vi.advanceTimersByTimeAsync(100)
    const reason = new Error('aborted by the player')
    controller.abort(reason)
    await vi.advanceTimersByTimeAsync(10_000)

    expect(await settled).toBe(reason)
    expect(fetchWithAuthRefresh).toHaveBeenCalledTimes(1)
  })
})
