import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { configureCmafEngine } from './environment'
import type { TrackManifest } from './manifest'
import { pickStartBitrate, readRememberedThroughput, rememberThroughput } from './throughputMemory'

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

/** A fixed clock, so entry ages are exact. */
const nowMs = 1_800_000_000_000

describe('pickStartBitrate', () => {
  it('opens at the lowest rung when nothing is known about the connection', () => {
    expect(pickStartBitrate({ manifest, throughputBps: null })).toBe(128)
  })

  it('opens at the top rung on a connection that comfortably affords it', () => {
    expect(pickStartBitrate({ manifest, throughputBps: 50_000_000 })).toBe(320)
  })

  it('opens mid-ladder when bandwidth only affords the middle rung', () => {
    expect(pickStartBitrate({ manifest, throughputBps: 500_000 })).toBe(192)
  })

  it('never opens above what the remembered bandwidth supports', () => {
    expect(pickStartBitrate({ manifest, throughputBps: 300_000 })).toBe(128)
  })

  it('opens at a rung whose cost exactly matches the affordable share', () => {
    expect(pickStartBitrate({ manifest, throughputBps: 384_000 })).toBe(192)
  })

  it('falls back to the lowest rung when even that is unaffordable', () => {
    expect(pickStartBitrate({ manifest, throughputBps: 1_000 })).toBe(128)
  })
})

describe('throughput memory', () => {
  beforeEach(() => {
    localStorage.clear()
    configureCmafEngine({ storage: localStorage })
  })

  afterEach(() => {
    configureCmafEngine({ storage: null })
    vi.restoreAllMocks()
  })

  it('keeps nothing when the host supplies no storage', () => {
    configureCmafEngine({ storage: null })
    rememberThroughput({ bps: 12_000_000 })

    expect(readRememberedThroughput()).toBeNull()
    expect(localStorage.getItem('player-throughput')).toBeNull()
  })

  it('returns null before anything has been measured', () => {
    expect(readRememberedThroughput()).toBeNull()
  })

  it('round-trips a measured estimate', () => {
    rememberThroughput({ bps: 12_000_000 })

    expect(readRememberedThroughput()).toBe(12_000_000)
  })

  it('ignores an estimate old enough to describe a different network', () => {
    const eightHoursAgo = Date.now() - 8 * 60 * 60 * 1000
    localStorage.setItem(
      'player-throughput',
      JSON.stringify({ bps: 12_000_000, savedAtMs: eightHoursAgo }),
    )

    expect(readRememberedThroughput()).toBeNull()
  })

  it('ignores a corrupted entry instead of throwing', () => {
    localStorage.setItem('player-throughput', 'not json')

    expect(readRememberedThroughput()).toBeNull()
  })

  it('trusts an estimate up to exactly six hours old', () => {
    vi.spyOn(Date, 'now').mockReturnValue(nowMs)
    const store = (ageMs: number) =>
      localStorage.setItem(
        'player-throughput',
        JSON.stringify({ bps: 12_000_000, savedAtMs: nowMs - ageMs }),
      )

    store(60 * 60 * 1000)
    expect(readRememberedThroughput()).toBe(12_000_000)
    store(6 * 60 * 60 * 1000)
    expect(readRememberedThroughput()).toBe(12_000_000)
    store(6 * 60 * 60 * 1000 + 1)
    expect(readRememberedThroughput()).toBeNull()
  })

  it.each([
    ['a non-numeric bandwidth', { bps: '5', savedAtMs: nowMs }],
    ['a non-numeric timestamp', { bps: 12_000_000, savedAtMs: 'today' }],
    ['a zero bandwidth', { bps: 0, savedAtMs: nowMs }],
  ])('ignores an entry with %s', (_label, entry) => {
    vi.spyOn(Date, 'now').mockReturnValue(nowMs)
    localStorage.setItem('player-throughput', JSON.stringify(entry))

    expect(readRememberedThroughput()).toBeNull()
  })

  it.each([0, -5])('keeps the previous estimate when asked to remember %i bps', (bps) => {
    rememberThroughput({ bps: 12_000_000 })
    rememberThroughput({ bps })

    expect(readRememberedThroughput()).toBe(12_000_000)
  })
})
