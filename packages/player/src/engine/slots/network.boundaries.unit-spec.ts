import { describe, expect, it } from 'vitest'
import {
  bufferedAheadOf,
  type MediaTiming,
  shouldDelayInitialPlayback,
  shouldPrefetchNextTrack,
} from './network'

/**
 * Exact thresholds and range selection. The `TimeRanges` stand-in throws on an index outside
 * `[0, length)`, as a real one throws `IndexSizeError`.
 */
type MediaShape = {
  currentTime: number
  duration?: number
  paused?: boolean
  buffered?: [number, number][]
}

const rangeAt = (ranges: [number, number][], index: number): [number, number] => {
  const range = ranges[index]
  if (index < 0 || range === undefined) throw new RangeError(`no buffered range ${index}`)
  return range
}

const media = ({
  buffered = [],
  duration = 200,
  paused = false,
  ...rest
}: MediaShape): MediaTiming => ({
  ...rest,
  buffered: {
    end: (index: number) => rangeAt(buffered, index)[1],
    length: buffered.length,
    start: (index: number) => rangeAt(buffered, index)[0],
  },
  duration,
  paused,
})

describe('bufferedAheadOf', () => {
  it('returns 0 when no range contains the playhead, reading only existing ranges', () => {
    expect(bufferedAheadOf(media({ buffered: [[0, 5]], currentTime: 10 }))).toBe(0)
  })

  it('measures the range that contains the playhead, not an earlier one', () => {
    expect(
      bufferedAheadOf(
        media({
          buffered: [
            [0, 5],
            [10, 20],
          ],
          currentTime: 12,
        }),
      ),
    ).toBe(8)
  })

  it('ignores a range that starts after the playhead', () => {
    expect(bufferedAheadOf(media({ buffered: [[15, 20]], currentTime: 12 }))).toBe(0)
  })

  it('counts a range that ends exactly at the playhead as containing it', () => {
    expect(
      bufferedAheadOf(
        media({
          buffered: [
            [0, 10],
            [10, 20],
          ],
          currentTime: 10,
        }),
      ),
    ).toBe(0)
  })
})

describe('shouldDelayInitialPlayback boundaries', () => {
  it('stops holding once the playhead reaches 1 s', () => {
    expect(shouldDelayInitialPlayback(media({ buffered: [[0, 2]], currentTime: 1 }), true)).toBe(
      false,
    )
  })

  it('starts at exactly 3 s buffered ahead', () => {
    expect(shouldDelayInitialPlayback(media({ buffered: [[0, 3]], currentTime: 0 }), true)).toBe(
      false,
    )
  })
})

describe('shouldPrefetchNextTrack boundaries', () => {
  it('never prefetches with a non-finite duration, even a negative one', () => {
    expect(
      shouldPrefetchNextTrack(
        media({ currentTime: 0, duration: Number.NEGATIVE_INFINITY, paused: true }),
        false,
      ),
    ).toBe(false)
  })

  it('prefetches with exactly 45 s remaining on a normal connection', () => {
    expect(shouldPrefetchNextTrack(media({ currentTime: 155, paused: true }), false)).toBe(true)
  })

  it('prefetches with exactly 8 s buffered ahead on a normal connection', () => {
    expect(
      shouldPrefetchNextTrack(media({ buffered: [[160, 168]], currentTime: 160 }), false),
    ).toBe(true)
  })

  it('prefetches with exactly 30 s remaining on a constrained connection', () => {
    expect(shouldPrefetchNextTrack(media({ buffered: [[170, 180]], currentTime: 170 }), true)).toBe(
      true,
    )
  })

  it('prefetches with exactly 8 s buffered ahead on a constrained connection', () => {
    expect(shouldPrefetchNextTrack(media({ buffered: [[175, 183]], currentTime: 175 }), true)).toBe(
      true,
    )
  })

  it('waits for 8 s buffered on a constrained connection even near the end', () => {
    expect(shouldPrefetchNextTrack(media({ buffered: [[175, 180]], currentTime: 175 }), true)).toBe(
      false,
    )
  })
})
