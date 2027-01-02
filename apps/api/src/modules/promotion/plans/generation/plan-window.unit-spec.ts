import { describe, expect, it } from '@jest/globals'
import { planWindow } from './plan-window'

const RELEASE = new Date('2026-09-26T18:00:00Z')

describe('planWindow', () => {
  it.each([
    ['long before the release', '2026-06-01T09:00:00Z', -28, 28],
    ['three days before it', '2026-09-23T23:00:00Z', -3, 28],
    ['on release day, before the hour', '2026-09-26T01:00:00Z', 0, 28],
    ['the day after', '2026-09-27T01:00:00Z', 1, 29],
    ['two hundred days after', '2027-04-14T12:00:00Z', 200, 228],
  ])('started %s, never reaches into the past', (_name, now, from, to) => {
    expect(planWindow(RELEASE, new Date(now))).toEqual({ from, to })
  })
})
