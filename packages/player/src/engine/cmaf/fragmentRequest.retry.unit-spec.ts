import { afterEach, describe, expect, it, vi } from 'vitest'
import { type RequestFragmentInput, requestFragment } from './fragmentRequest'

/** Backoff, error classification and cleanup of one retrying fragment request. */
const RETRY = { baseDelayMs: 0, maxAttempts: 3, timeoutMs: 1_000 }

type FetchRange = RequestFragmentInput['fetchRange']

const input = (overrides: Partial<RequestFragmentInput>): RequestFragmentInput => ({
  bitrate: 128,
  fetchRange: vi.fn(async () => new ArrayBuffer(4)),
  isCurrent: () => true,
  onRequestEnd: vi.fn(),
  onRequestStart: vi.fn(),
  range: [0, 3],
  retry: RETRY,
  ...overrides,
})

/** Fails once with `failure`, then returns two bytes. */
const failingOnceWith = (failure: unknown) =>
  vi.fn<FetchRange>().mockRejectedValueOnce(failure).mockResolvedValue(new ArrayBuffer(2))

describe('requestFragment error classification', () => {
  it.each([
    ['a thrown string', 'offline'],
    ['a thrown null', null],
    ['a status that is not a number', { status: 'unknown' }],
    ['HTTP 408', { status: 408 }],
    ['HTTP 500', { status: 500 }],
  ])('retries after %s', async (_label, failure) => {
    const fetchRange = failingOnceWith(failure)

    const bytes = await requestFragment(input({ fetchRange }))

    expect(bytes?.byteLength).toBe(2)
    expect(fetchRange).toHaveBeenCalledTimes(2)
  })
})

describe('requestFragment backoff', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('doubles the delay before each further attempt', async () => {
    vi.useFakeTimers()
    const fetchRange = vi
      .fn<FetchRange>()
      .mockRejectedValueOnce(new Error('offline'))
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue(new ArrayBuffer(2))

    const pending = requestFragment(input({ fetchRange, retry: { ...RETRY, baseDelayMs: 100 } }))

    await vi.advanceTimersByTimeAsync(99)
    expect(fetchRange).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1)
    expect(fetchRange).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(199)
    expect(fetchRange).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(1)
    expect(fetchRange).toHaveBeenCalledTimes(3)
    await expect(pending).resolves.toBeInstanceOf(ArrayBuffer)
  })

  it('does not abort the failed attempt while waiting out a backoff longer than the timeout', async () => {
    vi.useFakeTimers()
    const controllers: AbortController[] = []
    const fetchRange = failingOnceWith(new Error('offline'))

    const pending = requestFragment(
      input({
        fetchRange,
        onRequestStart: (controller) => controllers.push(controller),
        retry: { ...RETRY, baseDelayMs: 2_000 },
      }),
    )

    await vi.advanceTimersByTimeAsync(1_500)
    expect(controllers[0]?.signal.aborted).toBe(false)
    await vi.advanceTimersByTimeAsync(500)
    await expect(pending).resolves.toBeInstanceOf(ArrayBuffer)
  })
})

describe('requestFragment cleanup', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('releases the controller it published once the attempt settles', async () => {
    const onRequestStart = vi.fn<RequestFragmentInput['onRequestStart']>()
    const onRequestEnd = vi.fn<RequestFragmentInput['onRequestEnd']>()

    await requestFragment(input({ onRequestStart, onRequestEnd }))

    expect(onRequestEnd).toHaveBeenCalledTimes(1)
    expect(onRequestEnd.mock.calls[0]?.[0]).toBe(onRequestStart.mock.calls[0]?.[0])
  })

  it('cancels its timeout once the download succeeds', async () => {
    vi.useFakeTimers()
    const controllers: AbortController[] = []

    await requestFragment(input({ onRequestStart: (controller) => controllers.push(controller) }))
    await vi.advanceTimersByTimeAsync(RETRY.timeoutMs * 2)

    expect(controllers[0]?.signal.aborted).toBe(false)
  })

  it('measures the download from start to finish', async () => {
    vi.spyOn(performance, 'now').mockReturnValueOnce(1_000).mockReturnValueOnce(1_250)
    const onSample = vi.fn()

    await requestFragment(input({ onSample }))

    expect(onSample).toHaveBeenCalledWith({ bytes: 4, durationMs: 250 })
  })
})
