import { describe, expect, it } from '@jest/globals'
import { isValidCalendarWindow } from './calendar-window'

const DAY_MS = 86_400_000
const FROM = new Date('2026-11-01T00:00:00Z')
const fromPlus = (ms: number) => new Date(FROM.getTime() + ms)

describe('isValidCalendarWindow', () => {
  it('refuses an empty window', () => {
    expect(isValidCalendarWindow({ from: FROM, to: fromPlus(0) })).toBe(false)
  })

  it('accepts a window of exactly the longest length', () => {
    expect(isValidCalendarWindow({ from: FROM, to: fromPlus(120 * DAY_MS) })).toBe(true)
  })

  it('refuses a window one millisecond too long', () => {
    expect(isValidCalendarWindow({ from: FROM, to: fromPlus(120 * DAY_MS + 1) })).toBe(false)
  })
})
