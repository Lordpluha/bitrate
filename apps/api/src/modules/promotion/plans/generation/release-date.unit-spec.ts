import { describe, expect, it } from '@jest/globals'
import { canPlan } from './can-plan'
import { releaseDateOf } from './release-date'

const EARLY = new Date('2026-09-25T23:59:58Z')
const LATE = new Date('2026-09-26T00:00:00Z')
const NOW = new Date('2026-09-25T23:59:59Z')

describe('releaseDateOf', () => {
  it('uses the only date a release has', () => {
    expect(releaseDateOf({ scheduledAt: LATE, publishedAt: null })).toBe(LATE)
    expect(releaseDateOf({ scheduledAt: null, publishedAt: LATE })).toBe(LATE)
    expect(releaseDateOf({ scheduledAt: null, publishedAt: null })).toBeNull()
  })

  it('takes the later date, whether the release opened early or late', () => {
    expect(releaseDateOf({ scheduledAt: LATE, publishedAt: EARLY })).toBe(LATE)
    expect(releaseDateOf({ scheduledAt: EARLY, publishedAt: LATE })).toBe(LATE)
  })
})

describe('canPlan', () => {
  it('needs an upcoming date only until the release is out', () => {
    expect(canPlan({ scheduledAt: LATE, publishedAt: null }, NOW)).toBe(true)
    expect(canPlan({ scheduledAt: EARLY, publishedAt: null }, NOW)).toBe(false)
    expect(canPlan({ scheduledAt: NOW, publishedAt: null }, NOW)).toBe(false)
    expect(canPlan({ scheduledAt: null, publishedAt: null }, NOW)).toBe(false)
    expect(canPlan({ scheduledAt: null, publishedAt: EARLY }, NOW)).toBe(true)
  })
})
