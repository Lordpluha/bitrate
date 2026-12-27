import { describe, expect, it } from 'vitest'
import {
  compareByTitleOrDate,
  includesQuery,
} from '@/views/Library/model/library.utils'

const DAY_MS = 24 * 60 * 60 * 1000

describe('includesQuery', () => {
  it('matches a query regardless of letter case on either side', () => {
    expect(includesQuery('Midnight City', 'CITY')).toBe(true)
    expect(includesQuery('MIDNIGHT CITY', 'night')).toBe(true)
  })

  it('does not match when the value lacks the query', () => {
    expect(includesQuery('Midnight City', 'dawn')).toBe(false)
  })

  it('treats a missing value as no match', () => {
    expect(includesQuery(undefined, 'city')).toBe(false)
    expect(includesQuery(undefined, '')).toBe(false)
  })
})

describe('compareByTitleOrDate', () => {
  it('orders by title alphabetically in title mode, ignoring dates', () => {
    expect(
      compareByTitleOrDate(
        'Alpha',
        'Beta',
        '2026-01-01',
        '2026-01-02',
        'title',
      ),
    ).toBeLessThan(0)
    expect(
      compareByTitleOrDate(
        'Beta',
        'Alpha',
        '2026-01-02',
        '2026-01-01',
        'title',
      ),
    ).toBeGreaterThan(0)
  })

  it('puts the newer date first in recent mode, ignoring titles', () => {
    expect(
      compareByTitleOrDate(
        'Alpha',
        'Beta',
        '2026-01-01T00:00:00.000Z',
        '2026-01-02T00:00:00.000Z',
        'recent',
      ),
    ).toBe(DAY_MS)
    expect(
      compareByTitleOrDate(
        'Alpha',
        'Beta',
        '2026-01-03T00:00:00.000Z',
        '2026-01-01T00:00:00.000Z',
        'recent',
      ),
    ).toBe(-2 * DAY_MS)
  })

  it('treats a missing or invalid date as the oldest possible', () => {
    const newer = '2026-01-01T00:00:00.000Z'
    const newerMs = Date.parse(newer)

    expect(compareByTitleOrDate('A', 'B', null, newer, 'recent')).toBe(newerMs)
    expect(compareByTitleOrDate('A', 'B', newer, undefined, 'recent')).toBe(
      -newerMs,
    )
    expect(compareByTitleOrDate('A', 'B', 'not a date', newer, 'recent')).toBe(
      newerMs,
    )
    expect(compareByTitleOrDate('A', 'B', null, '', 'recent')).toBe(0)
  })
})
