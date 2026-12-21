import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { TrackManifest } from './manifest'
import { BitrateSelector } from './bitrateSelector'
import { configureCmafEngine } from './environment'

/** The `abr` trace a developer reads to see why quality changed. */
const ladder: TrackManifest = {
  durationMs: 10_000,
  durationTicks: 480_000,
  renditions: [64, 128, 320].map((bitrate) => ({
    bitrate,
    codec: 'mp4a.40.2',
    fragments: [[0, 480_000, 2, 2]],
    initRange: [0, 1],
    size: 4,
  })),
  timescale: 48_000,
  version: 1,
}

const abrCalls = (calls: unknown[][]) =>
  calls.filter(([line]) => String(line).includes('[player:abr]'))

describe('BitrateSelector trace', () => {
  beforeEach(() => {
    localStorage.clear()
    configureCmafEngine({ debugByDefault: true, storage: localStorage })
  })

  afterEach(() => {
    configureCmafEngine({ debugByDefault: false })
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('traces a drop with its label, direction, estimate and buffer', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined)
    const selector = new BitrateSelector({
      initialBitrate: 320,
      manifest: ladder,
      maxBitrate: null,
    })
    selector.setLabel('next')
    selector.noteStall()

    selector.next(3)

    const [call] = abrCalls(log.mock.calls)
    expect(String(call?.[0])).toContain('next: ↓ 320k → 64k')
    expect(call?.[3]).toEqual({ 'оценка полосы': 'ещё нет', 'буфер впереди': '3.0 с' })
  })

  it('traces a climb as an upgrade', () => {
    vi.useFakeTimers()
    vi.setSystemTime(1_000_000)
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined)
    const selector = new BitrateSelector({ manifest: ladder, maxBitrate: null })
    selector.addSample({ bytes: 1_000_000, durationMs: 1_000 })

    expect(selector.next(30)).toBe(64)
    vi.setSystemTime(1_008_000)
    expect(selector.next(30)).toBe(128)

    const [call] = abrCalls(log.mock.calls)
    expect(String(call?.[0])).toContain('↑ 64k → 128k')
  })
})
