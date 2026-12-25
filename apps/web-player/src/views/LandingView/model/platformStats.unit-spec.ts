import { describe, expect, it } from 'vitest'
import { formatStat, parsePlatformStats, worthShowing } from './platformStats'

describe('parsePlatformStats', () => {
  it('accepts the API totals', () => {
    expect(
      parsePlatformStats({ artists: 12, listeners: 340, tracks: 5600 }),
    ).toEqual({ artists: 12, listeners: 340, tracks: 5600 })
  })

  it('drops anything that is not three whole, non-negative counts', () => {
    expect(parsePlatformStats({ artists: 12, listeners: 340 })).toBeNull()
    expect(
      parsePlatformStats({ artists: -1, listeners: 340, tracks: 1 }),
    ).toBeNull()
    expect(
      parsePlatformStats({ artists: '12', listeners: 340, tracks: 1 }),
    ).toBeNull()
    expect(parsePlatformStats(null)).toBeNull()
  })
})

describe('formatStat', () => {
  it('writes small counts in full and large ones compactly, in the landing language', () => {
    expect(formatStat({ value: 940, locale: 'en' })).toBe('940')
    expect(formatStat({ value: 12_400, locale: 'en' })).toBe('12.4K')
    expect(formatStat({ value: 12_400, locale: 'uk' })).toBe('12,4\u00a0тис.')
  })
})

describe('worthShowing', () => {
  it('shows totals that already read as a real catalogue', () => {
    expect(
      worthShowing({ artists: 320, listeners: 48_200, tracks: 12_400 }),
    ).toBe(true)
  })

  it('hides small totals, which would argue against signing up', () => {
    expect(worthShowing({ artists: 48, listeners: 12_400, tracks: 960 })).toBe(
      false,
    )
    expect(worthShowing({ artists: 320, listeners: 40, tracks: 12_400 })).toBe(
      false,
    )
  })
})

describe('formatStat at the compact threshold', () => {
  it('writes counts just below ten thousand in full and ten thousand compactly', () => {
    expect(formatStat({ value: 9_999, locale: 'en' })).toBe('9,999')
    expect(formatStat({ value: 10_000, locale: 'en' })).toBe('10K')
  })
})

describe('worthShowing at the thresholds', () => {
  const atThreshold = { artists: 100, listeners: 1000, tracks: 1000 }

  it('shows totals that exactly reach every threshold', () => {
    expect(worthShowing(atThreshold)).toBe(true)
  })

  it('hides totals when any single count is one short', () => {
    expect(worthShowing({ ...atThreshold, tracks: 999 })).toBe(false)
    expect(worthShowing({ ...atThreshold, artists: 99 })).toBe(false)
    expect(worthShowing({ ...atThreshold, listeners: 999 })).toBe(false)
  })

  it('hides a small catalogue even when artists and listeners are large', () => {
    expect(worthShowing({ artists: 320, listeners: 48_200, tracks: 960 })).toBe(
      false,
    )
  })
})
