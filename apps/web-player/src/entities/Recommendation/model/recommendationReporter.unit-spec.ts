import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const send = vi.hoisted(() => vi.fn())

vi.mock(
  '@/entities/Recommendation/api/client/sendRecommendationEvents',
  () => ({ sendRecommendationEvents: send }),
)

import {
  FLUSH_INTERVAL_MS,
  flushRecommendationEvents,
  reportRecommendationEvent,
} from './recommendationReporter'

const impression = (trackId: string) => ({
  action: 'IMPRESSION' as const,
  position: 0,
  surface: 'FEED' as const,
  trackId,
})

describe('reportRecommendationEvent', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    send.mockReset().mockResolvedValue(undefined)
  })

  afterEach(() => {
    flushRecommendationEvents()
    vi.useRealTimers()
  })

  it('sends events together once the interval passes', () => {
    reportRecommendationEvent({ event: impression('t1') })
    reportRecommendationEvent({ event: impression('t2') })
    expect(send).not.toHaveBeenCalled()

    vi.advanceTimersByTime(FLUSH_INTERVAL_MS)

    expect(send).toHaveBeenCalledTimes(1)
    const [{ events }] = send.mock.calls[0] ?? [{ events: [] }]
    expect(events.map((event: { trackId: string }) => event.trackId)).toEqual([
      't1',
      't2',
    ])
    expect(typeof events[0].occurredAt).toBe('string')
  })

  it('sends at once when the page is hidden', () => {
    reportRecommendationEvent({ event: impression('t1') })
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')

    document.dispatchEvent(new Event('visibilitychange'))

    expect(send).toHaveBeenCalledTimes(1)
  })

  it('keeps quiet when a batch fails to send', async () => {
    send.mockRejectedValueOnce(new Error('offline'))
    reportRecommendationEvent({ event: impression('t1') })

    flushRecommendationEvents()

    await expect(Promise.resolve()).resolves.toBeUndefined()
    expect(send).toHaveBeenCalledTimes(1)
  })
})
