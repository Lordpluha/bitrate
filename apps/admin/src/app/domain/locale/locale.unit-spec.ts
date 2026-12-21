import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_LOCALE,
  INTL_LOCALE_TAG,
  isAppLocale,
  LOCALE_STORAGE_KEY,
  LOCALES,
  readPersistedLocale,
} from './locale'

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

describe('INTL_LOCALE_TAG', () => {
  it('maps every locale to its BCP-47 tag', () => {
    expect(INTL_LOCALE_TAG).toEqual({ en: 'en-US', uk: 'uk-UA' })
  })

  it('has a tag for each supported locale', () => {
    expect(Object.keys(INTL_LOCALE_TAG).sort()).toEqual([...LOCALES].sort())
  })
})

describe('isAppLocale', () => {
  it.each(['en', 'uk'])('accepts %s', (value) => {
    expect(isAppLocale(value)).toBe(true)
  })

  it.each(['de', 'EN', '', null, undefined])('rejects %s', (value) => {
    expect(isAppLocale(value)).toBe(false)
  })
})

describe('readPersistedLocale', () => {
  it('returns the stored locale when it is supported', () => {
    localStorage.setItem(LOCALE_STORAGE_KEY, 'uk')

    expect(readPersistedLocale()).toBe('uk')
  })

  it('falls back to the default when nothing is stored', () => {
    expect(readPersistedLocale()).toBe(DEFAULT_LOCALE)
  })

  it('falls back to the default when the stored value is not a supported locale', () => {
    localStorage.setItem(LOCALE_STORAGE_KEY, 'fr')

    expect(readPersistedLocale()).toBe('en')
  })

  it('falls back to the default when storage throws on access', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })

    expect(readPersistedLocale()).toBe('en')
  })
})
