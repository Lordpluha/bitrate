import { createI18n } from '@shared/i18n'
import { describe, expect, it } from 'vitest'
import { artistAnalyticsSchema, changeLabel } from './analytics.schema'

const en = createI18n({ locale: 'en' }).t

describe('changeLabel', () => {
  it('signs the rounded change against the previous period', () => {
    expect(changeLabel(150, 100, en)).toBe('+50% vs previous period')
    expect(changeLabel(75, 100, en)).toBe('−25% vs previous period')
  })

  it('names a flat period and a first period instead of a percentage', () => {
    expect(changeLabel(100, 100, en)).toBe('No change')
    expect(changeLabel(0, 0, en)).toBe('No change')
    expect(changeLabel(12, 0, en)).toBe('New this period')
  })

  it('speaks the workspace language', () => {
    expect(changeLabel(150, 100, createI18n({ locale: 'pl' }).t)).toBe(
      '+50% względem poprzedniego okresu',
    )
  })
})

const overview = {
  state: 'READY',
  period: {
    from: '2026-10-01T00:00:00+02:00',
    to: '2026-10-28T00:00:00+02:00',
    days: 28,
    timezone: 'UTC',
  },
  freshness: '2026-10-28T00:00:00+02:00',
  totals: { plays: 10, listeners: 2 },
  previous: { plays: 4, listeners: 1 },
  daily: [{ date: '2026-10-27', plays: 10 }],
  topTracks: [],
  external: [{ source: 'SPOTIFY', state: 'NOT_CONNECTED' }],
}

describe('artistAnalyticsSchema', () => {
  it('keeps every field of an overview with offset timestamps', () => {
    expect(artistAnalyticsSchema.parse(overview)).toEqual(overview)
  })

  it('accepts each overview state', () => {
    for (const state of ['NO_TRACKS', 'NO_DATA_YET', 'READY'])
      expect(
        artistAnalyticsSchema.safeParse({ ...overview, state }).success,
      ).toBe(true)
  })

  it('accepts each external source', () => {
    for (const source of ['SPOTIFY', 'APPLE_MUSIC', 'YOUTUBE_MUSIC'])
      expect(
        artistAnalyticsSchema.safeParse({
          ...overview,
          external: [{ source, state: 'NOT_CONNECTED' }],
        }).success,
      ).toBe(true)
  })

  it('rejects negative totals', () => {
    expect(
      artistAnalyticsSchema.safeParse({
        ...overview,
        totals: { plays: -1, listeners: 2 },
      }).success,
    ).toBe(false)
  })
})
