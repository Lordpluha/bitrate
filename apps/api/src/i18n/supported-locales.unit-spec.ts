import { describe, expect, it } from '@jest/globals'
import { toSupportedLocale } from './supported-locales'

describe('toSupportedLocale', () => {
  it('falls back to English for a missing tag', () => {
    expect(toSupportedLocale(undefined)).toBe('en')
  })

  it('narrows a region tag to its base language', () => {
    expect(toSupportedLocale('PL-pl')).toBe('pl')
  })

  it('ignores whitespace around the first language of a list', () => {
    expect(toSupportedLocale('  uk-UA , en;q=0.5')).toBe('uk')
  })

  it('falls back to English for an unsupported language', () => {
    expect(toSupportedLocale('de-DE,uk')).toBe('en')
  })
})
