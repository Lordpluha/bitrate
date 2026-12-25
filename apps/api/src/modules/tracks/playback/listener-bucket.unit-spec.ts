import { describe, expect, it } from '@jest/globals'
import {
  chargeListenerBucket,
  LISTENER_BUCKET_TTL_SECONDS,
  LISTENER_BURST_MS,
  listenerRetryAfterSeconds,
} from './listener-bucket'

const full = { levelMs: LISTENER_BURST_MS, updatedAtMs: 0 }

describe('LISTENER_BUCKET_TTL_SECONDS', () => {
  const drainSeconds = LISTENER_BUCKET_TTL_SECONDS - 60

  it('outlives the drain of a full bucket by one minute', () => {
    expect(chargeListenerBucket(full, LISTENER_BURST_MS, drainSeconds * 1000).excessMs).toBe(0)
  })

  it('does not outlive a bucket that is still draining by more than that minute', () => {
    const charge = chargeListenerBucket(full, LISTENER_BURST_MS, (drainSeconds - 1) * 1000)

    expect(charge.excessMs).toBeGreaterThan(0)
  })
})

describe('chargeListenerBucket', () => {
  it('stores a charge that fits and leaves an overflowing one unstored', () => {
    expect(chargeListenerBucket(undefined, 10_000, 5)).toEqual({
      excessMs: 0,
      bucket: { levelMs: 10_000, updatedAtMs: 5 },
    })
    expect(chargeListenerBucket(full, 10_000, 0)).toEqual({ excessMs: 10_000, bucket: full })
  })
})

describe('listenerRetryAfterSeconds', () => {
  it('waits until the overflow has drained at the stream rate, at least one second', () => {
    expect(listenerRetryAfterSeconds(10_000)).toBe(5)
    expect(listenerRetryAfterSeconds(1)).toBe(1)
  })
})
