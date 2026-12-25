import { describe, expect, it, vi } from 'vitest'
import { useFormats } from './useFormats'

vi.mock('@shared/i18n', () => ({ useI18n: () => ({ locale: 'en' }) }))

describe('analytics formats', () => {
  it('groups whole numbers in the workspace language', () => {
    expect(useFormats().number(1234567)).toBe('1,234,567')
  })

  it('rounds ratios to one decimal place', () => {
    expect(useFormats().ratio(1.25)).toBe('1.3')
    expect(useFormats().ratio(2)).toBe('2')
  })

  it('formats a day as a short UTC month and day', () => {
    expect(useFormats().day('2026-03-05T23:30:00-05:00')).toBe('Mar 6')
  })
})
