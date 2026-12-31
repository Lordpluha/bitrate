import { describe, expect, it } from 'vitest'
import { canChangeDate, needsReleaseDate } from './needsReleaseDate'

const NOW = new Date('2026-12-31T12:00:00Z')
const PAST = '2026-12-01T12:00:00Z'
const UPCOMING = '2027-01-20T12:00:00Z'

describe('needsReleaseDate', () => {
  it('never asks for a date once the music is out', () => {
    for (const status of ['RELEASED', 'UNPUBLISHED'] as const)
      for (const scheduledAt of [null, PAST])
        expect(needsReleaseDate({ status, scheduledAt }, false, NOW)).toBe(
          false,
        )
  })

  it('asks for an upcoming date before a new plan of unreleased music', () => {
    const ask = (scheduledAt: string | null) =>
      needsReleaseDate({ status: 'DRAFT', scheduledAt }, false, NOW)
    expect([ask(null), ask(PAST), ask(UPCOMING)]).toEqual([true, true, false])
  })

  it('keeps showing an existing plan after its date passed, but not without a date', () => {
    const ask = (scheduledAt: string | null) =>
      needsReleaseDate({ status: 'READY', scheduledAt }, true, NOW)
    expect([ask(PAST), ask(null)]).toEqual([false, true])
  })
})

describe('canChangeDate', () => {
  it('follows the statuses whose date the API still changes', () => {
    expect(canChangeDate({ status: 'DRAFT' })).toBe(true)
    expect(canChangeDate({ status: 'READY' })).toBe(true)
    expect(canChangeDate({ status: 'SUBMITTED' })).toBe(false)
    expect(canChangeDate({ status: 'SCHEDULED' })).toBe(false)
  })
})
