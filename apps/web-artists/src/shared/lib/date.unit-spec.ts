import { describe, expect, it } from 'vitest'
import { formatDateTimeUtc } from './date'

describe('formatDateTimeUtc', () => {
  it('shows a medium date and short time in UTC, whatever the offset given', () => {
    // ICU puts a narrow no-break space before the day period; compare plain spaces.
    expect(
      formatDateTimeUtc('2026-03-04T23:30:00+02:00').replace(/\s/g, ' '),
    ).toBe('Mar 4, 2026, 9:30 PM')
  })

  it('formats in the requested locale', () => {
    expect(formatDateTimeUtc('2026-03-04T21:30:00Z', 'de-DE')).toBe(
      '04.03.2026, 21:30',
    )
  })
})
