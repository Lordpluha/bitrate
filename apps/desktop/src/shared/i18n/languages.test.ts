import { describe, expect, it, vi } from 'vitest'
import { detectLanguage, isLanguage, LANGUAGES } from './languages'

const stubOsLanguage = (value: string) => {
  vi.spyOn(navigator, 'language', 'get').mockReturnValue(value)
}

describe('isLanguage', () => {
  it.each(LANGUAGES)('accepts the shipped language %s', (language) => {
    expect(isLanguage(language)).toBe(true)
  })

  it.each(['de', 'EN', '', null, undefined, 1])('rejects %s', (value) => {
    expect(isLanguage(value)).toBe(false)
  })
})

describe('detectLanguage', () => {
  it('uses the OS language when it is shipped', () => {
    stubOsLanguage('uk-UA')
    expect(detectLanguage()).toBe('uk')
  })

  it('ignores the case of the OS language tag', () => {
    stubOsLanguage('PL-pl')
    expect(detectLanguage()).toBe('pl')
  })

  it('accepts a bare language tag', () => {
    stubOsLanguage('pl')
    expect(detectLanguage()).toBe('pl')
  })

  it('falls back to English for a language it does not ship', () => {
    stubOsLanguage('de-DE')
    expect(detectLanguage()).toBe('en')
  })
})
