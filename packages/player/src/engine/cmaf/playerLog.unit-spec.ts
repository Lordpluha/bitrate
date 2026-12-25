import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from 'vitest'

import { configureCmafEngine } from './environment'
import { logFragment, mbps, playerLog } from './playerLog'

type LogSpy = MockInstance<typeof console.log>

const storageWith = (value: string | null) => ({
  getItem: vi.fn(() => value),
  setItem: vi.fn(),
})

describe('playerLog', () => {
  let log: LogSpy

  beforeEach(() => {
    log = vi.spyOn(console, 'log').mockImplementation(() => undefined)
  })

  afterEach(() => {
    configureCmafEngine({ debugByDefault: false, storage: null })
    vi.restoreAllMocks()
  })

  it('prints by default when the host enables tracing and keeps no storage', () => {
    configureCmafEngine({ debugByDefault: true, storage: null })

    playerLog('seek', 'to 10 s')

    expect(log).toHaveBeenCalledTimes(1)
  })

  it('stays silent by default when the host leaves tracing off', () => {
    configureCmafEngine({ debugByDefault: false, storage: storageWith(null) })

    playerLog('seek', 'to 10 s')

    expect(log).not.toHaveBeenCalled()
  })

  it("turns tracing on with the '1' switch even when the host default is off", () => {
    configureCmafEngine({ debugByDefault: false, storage: storageWith('1') })

    playerLog('seek', 'to 10 s')

    expect(log).toHaveBeenCalledTimes(1)
  })

  it("turns tracing off with the '0' switch even when the host default is on", () => {
    configureCmafEngine({ debugByDefault: true, storage: storageWith('0') })

    playerLog('seek', 'to 10 s')
    logFragment({ bitrate: 128, bufferedAhead: 1, bytes: 1, durationMs: 1, index: 0, label: 'a' })

    expect(log).not.toHaveBeenCalled()
  })

  it('falls back to the host default for any other switch value', () => {
    configureCmafEngine({ debugByDefault: true, storage: storageWith('yes') })
    playerLog('seek', 'to 10 s')
    expect(log).toHaveBeenCalledTimes(1)

    configureCmafEngine({ debugByDefault: false, storage: storageWith('yes') })
    playerLog('seek', 'to 10 s')
    expect(log).toHaveBeenCalledTimes(1)
  })

  it('prints a styled channel label, with details only when given', () => {
    configureCmafEngine({ debugByDefault: true })

    playerLog('abr', 'switch up')
    playerLog('abr', 'switch down', { from: 320 })

    expect(log).toHaveBeenNthCalledWith(
      1,
      '%c[player:abr]%c switch up',
      'color:orange;font-weight:bold',
      'color:inherit',
    )
    expect(log).toHaveBeenNthCalledWith(
      2,
      '%c[player:abr]%c switch down',
      'color:orange;font-weight:bold',
      'color:inherit',
      { from: 320 },
    )
  })
})

describe('mbps', () => {
  it('formats bits per second as megabits with two decimals', () => {
    expect(mbps(2_500_000)).toBe('2.50 Mbps')
  })
})

describe('logFragment', () => {
  let log: LogSpy

  beforeEach(() => {
    log = vi.spyOn(console, 'log').mockImplementation(() => undefined)
    configureCmafEngine({ debugByDefault: true, storage: null })
  })

  afterEach(() => {
    configureCmafEngine({ debugByDefault: false, storage: null })
    vi.restoreAllMocks()
  })

  it('reports size, time, throughput and buffer ahead of one fragment', () => {
    logFragment({
      bitrate: 320,
      bufferedAhead: 12.34,
      bytes: 250_000,
      durationMs: 500.4,
      index: 7,
      label: 'active',
    })

    expect(log).toHaveBeenCalledWith(
      '%c[player:fragment]%c active #7 @ 320k — 244.1 KB за 500 мс',
      'color:limegreen',
      'color:inherit',
      { скорость: '4.00 Mbps', 'буфер впереди': '12.3 с' },
    )
  })

  it('treats a sub-millisecond download as one millisecond', () => {
    logFragment({ bitrate: 128, bufferedAhead: 0, bytes: 125, durationMs: 0, index: 0, label: 'a' })

    expect(log).toHaveBeenCalledWith(
      expect.any(String),
      'color:limegreen',
      'color:inherit',
      expect.objectContaining({ скорость: '1.00 Mbps' }),
    )
  })

  it('prints nothing when tracing is off', () => {
    configureCmafEngine({ debugByDefault: false })

    logFragment({ bitrate: 128, bufferedAhead: 0, bytes: 1, durationMs: 1, index: 0, label: 'a' })

    expect(log).not.toHaveBeenCalled()
  })
})
