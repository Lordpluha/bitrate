import { describe, expect, it } from 'vitest'
import { formatRelativeTime } from './formatRelativeTime'

const NOW = new Date('2026-12-01T12:00:00.000Z')
const ago = (seconds: number) => new Date(NOW.getTime() - seconds * 1000).toISOString()

describe('formatRelativeTime', () => {
  it.each([
    [20, 'now'],
    [60, '1 minute ago'],
    [5 * 60, '5 minutes ago'],
    [2 * 3600, '2 hours ago'],
    [26 * 3600, 'yesterday'],
    [3 * 86_400, '3 days ago'],
    [21 * 86_400, '3 weeks ago'],
    [60 * 86_400, '2 months ago'],
    [400 * 86_400, 'last year'],
  ])('describes %i seconds ago as "%s"', (seconds, text) => {
    expect(formatRelativeTime(ago(seconds), NOW, 'en')).toBe(text)
  })

  it('uses the interface language', () => {
    expect(formatRelativeTime(ago(26 * 3600), NOW, 'uk')).toBe('учора')
  })
})
