import { describe, expect, it } from '@jest/globals'
import { LocalPlaybackPacer } from './local-playback-pacer'
import { PlaybackPacingError } from './playback-pacing'

const HOUR_MS = 60 * 60 * 1000
const MAX_ENTRIES = 10_000
const subject = { userId: 'listener', trackId: 'track' }

const refusal = (run: () => void): PlaybackPacingError => {
  try {
    run()
  } catch (error) {
    if (error instanceof PlaybackPacingError) return error
    throw error
  }
  throw new Error('expected a PlaybackPacingError')
}

/** Charges one short fragment for `count` other listeners, each on their own track. */
const chargeOthers = (pacer: LocalPlaybackPacer, from: number, count: number) => {
  for (let index = from; index < from + count; index++) {
    pacer.charge({ userId: `other-${index}`, trackId: `track-${index}` }, 1_000, 0)
  }
}

describe('LocalPlaybackPacer', () => {
  it('refuses audio past the allowance with the seconds until it fits', () => {
    const pacer = new LocalPlaybackPacer()
    pacer.charge(subject, 60_000, 0)

    expect(refusal(() => pacer.charge(subject, 10_000, 0)).retryAfterSeconds).toBe(10)
  })

  it('keeps a track budget charged a few milliseconds ago', () => {
    const pacer = new LocalPlaybackPacer()
    pacer.charge(subject, 60_000, 0)

    expect(() => pacer.charge(subject, 10_000, 10)).toThrow(PlaybackPacingError)
  })

  it('keeps a track budget idle for just under an hour', () => {
    const pacer = new LocalPlaybackPacer()
    pacer.charge(subject, 10_000, 0)

    expect(() => pacer.charge(subject, 70_000, HOUR_MS - 1)).not.toThrow()
  })

  it('starts a track budget over once it has been idle for an hour', () => {
    const pacer = new LocalPlaybackPacer()
    pacer.charge(subject, 10_000, 0)

    expect(() => pacer.charge(subject, 70_000, HOUR_MS)).toThrow(PlaybackPacingError)
  })

  describe('memory bound', () => {
    it('keeps every budget while the map holds at most its limit', () => {
      const pacer = new LocalPlaybackPacer()
      pacer.charge(subject, 60_000, 0)
      chargeOthers(pacer, 0, MAX_ENTRIES - 1)

      expect(() => pacer.charge(subject, 10_000, 0)).toThrow(PlaybackPacingError)
    })

    it('drops the least recently charged budget beyond the limit', () => {
      const pacer = new LocalPlaybackPacer()
      pacer.charge(subject, 60_000, 0)
      chargeOthers(pacer, 0, MAX_ENTRIES)

      expect(() => pacer.charge(subject, 10_000, 0)).not.toThrow()
    })

    it('counts a new charge as recent use, so an active budget is not the one dropped', () => {
      const pacer = new LocalPlaybackPacer()
      pacer.charge(subject, 10_000, 0)
      chargeOthers(pacer, 0, MAX_ENTRIES - 1)
      pacer.charge(subject, 10_000, 0)
      chargeOthers(pacer, MAX_ENTRIES - 1, 1)

      expect(() => pacer.charge(subject, 50_000, 0)).toThrow(PlaybackPacingError)
    })
  })
})
