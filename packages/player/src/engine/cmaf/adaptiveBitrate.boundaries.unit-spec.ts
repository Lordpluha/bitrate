import { beforeEach, describe, expect, it } from 'vitest'

import type { AbrDecisionInput } from './adaptiveBitrate'
import { AdaptiveBitrateController } from './adaptiveBitrate'
import type { TrackManifest } from './manifest'

const manifest = {
  version: 1,
  timescale: 48_000,
  durationTicks: 2_880_000,
  durationMs: 60_000,
  renditions: [128, 192, 320].map((bitrate) => ({
    bitrate,
    codec: 'mp4a.40.2',
    size: 1_000,
    initRange: [0, 707] as [number, number],
    fragments: [],
  })),
} satisfies TrackManifest

type DecisionOverrides = Pick<AbrDecisionInput, 'currentBitrate' | 'nowMs'> &
  Partial<Pick<AbrDecisionInput, 'bufferedAhead'>>

describe('AdaptiveBitrateController estimate and seed', () => {
  let abr: AdaptiveBitrateController

  beforeEach(() => {
    abr = new AdaptiveBitrateController()
  })

  it('blends a new sample into the previous estimate instead of replacing it', () => {
    abr.addSample({ bytes: 125_000, durationMs: 1_000 })
    abr.addSample({ bytes: 250_000, durationMs: 1_000 })

    expect(abr.estimatedBps).toBeCloseTo(1_350_000)
  })

  it('ignores a zero seed', () => {
    abr.seed(0)

    expect(abr.estimatedBps).toBeNull()
  })

  it('ignores a negative seed', () => {
    abr.seed(-1_000)

    expect(abr.estimatedBps).toBeNull()
  })
})

describe('AdaptiveBitrateController decision boundaries', () => {
  let abr: AdaptiveBitrateController

  const decide = (input: DecisionOverrides) =>
    abr.decide({ bufferedAhead: 30, manifest, ...input })

  beforeEach(() => {
    abr = new AdaptiveBitrateController()
  })

  it('treats a rung that costs exactly the safe bandwidth as affordable', () => {
    /** 256 kbps × 0.75 safety factor is exactly the 192 kbps rung. */
    abr.seed(256_000)

    expect(decide({ currentBitrate: 192, nowMs: 100_000 })).toBe(192)
  })

  it('never upgrades past the best affordable rung, however long it holds', () => {
    abr.seed(256_000)
    decide({ currentBitrate: 192, nowMs: 100_000 })

    expect(decide({ currentBitrate: 192, nowMs: 120_000 })).toBe(192)
  })

  it('keeps refusing an upgrade while the buffer stays thin', () => {
    abr.seed(5_000_000)
    decide({ bufferedAhead: 4, currentBitrate: 128, nowMs: 100_000 })

    expect(decide({ bufferedAhead: 4, currentBitrate: 128, nowMs: 120_000 })).toBe(128)
  })

  it('accepts a buffer of exactly the upgrade minimum', () => {
    abr.seed(5_000_000)
    decide({ bufferedAhead: 20, currentBitrate: 128, nowMs: 100_000 })

    expect(decide({ bufferedAhead: 20, currentBitrate: 128, nowMs: 120_000 })).toBe(192)
  })

  it('does not upgrade on the first eligible decision, however late it comes', () => {
    abr.seed(5_000_000)

    expect(decide({ currentBitrate: 128, nowMs: 100_000 })).toBe(128)
  })

  it('upgrades once headroom has held for exactly the stability window', () => {
    abr.seed(5_000_000)
    decide({ currentBitrate: 128, nowMs: 100_000 })

    expect(decide({ currentBitrate: 128, nowMs: 108_000 })).toBe(192)
  })

  it('waits just short of the stability window', () => {
    abr.seed(5_000_000)
    decide({ currentBitrate: 128, nowMs: 100_000 })

    expect(decide({ currentBitrate: 128, nowMs: 107_999 })).toBe(128)
  })
})
