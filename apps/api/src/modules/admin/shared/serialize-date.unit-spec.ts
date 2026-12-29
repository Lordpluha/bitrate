import { describe, expect, it } from '@jest/globals'
import { isoOrNull } from './serialize-date'

describe('isoOrNull', () => {
  it('serialises a date as ISO 8601 UTC', () => {
    expect(isoOrNull(new Date('2026-03-01T10:20:30.123Z'))).toBe('2026-03-01T10:20:30.123Z')
  })

  it('keeps null as null', () => {
    expect(isoOrNull(null)).toBeNull()
  })
})
