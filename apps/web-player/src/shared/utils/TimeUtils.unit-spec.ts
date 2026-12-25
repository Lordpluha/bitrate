import { describe, expect, it } from 'vitest'
import { createI18n } from '@/shared/i18n/model/createI18n'
import { formatTotalDuration } from './TimeUtils'

const { t } = createI18n({ locale: 'en' })

describe('formatTotalDuration', () => {
  it('shows only minutes under an hour', () => {
    expect(formatTotalDuration({ duration: 42 * 60 + 30, t })).toBe('42 min')
    expect(formatTotalDuration({ duration: 59, t })).toBe('0 min')
  })

  it('shows hours and the remaining minutes from an hour up', () => {
    expect(formatTotalDuration({ duration: 3600, t })).toBe('1 hr 0 min')
    expect(formatTotalDuration({ duration: 2 * 3600 + 5 * 60 + 59, t })).toBe(
      '2 hr 5 min',
    )
  })
})
