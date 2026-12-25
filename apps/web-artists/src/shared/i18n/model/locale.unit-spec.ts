import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  clientLocale,
  LOCALE_COOKIE,
  readLocaleCookie,
  resolveLocale,
} from './locale'

describe('readLocaleCookie', () => {
  it('reads the locale from a document.cookie string', () => {
    expect(readLocaleCookie(`theme=dark; ${LOCALE_COOKIE}=uk; other=1`)).toBe(
      'uk',
    )
  })

  it('is undefined when the cookie is absent', () => {
    expect(readLocaleCookie(`x${LOCALE_COOKIE}=uk; theme=dark`)).toBeUndefined()
  })
})

describe('resolveLocale', () => {
  it('uses the saved cookie locale over the browser languages', () => {
    expect(
      resolveLocale({ cookie: 'pl', acceptLanguage: 'uk-UA,uk;q=0.9' }),
    ).toBe('pl')
  })

  it('ignores an unsupported cookie value', () => {
    expect(resolveLocale({ cookie: 'de', acceptLanguage: 'uk-UA' })).toBe('uk')
  })

  it('picks the most preferred supported browser language', () => {
    expect(
      resolveLocale({ acceptLanguage: 'de-DE,de;q=0.9,en;q=0.5,pl;q=0.7' }),
    ).toBe('pl')
  })

  it('falls back to English when nothing matches', () => {
    expect(resolveLocale({ acceptLanguage: 'de-DE,fr;q=0.8' })).toBe('en')
    expect(resolveLocale({})).toBe('en')
  })

  it('reads language tags with spaces after the commas', () => {
    expect(resolveLocale({ acceptLanguage: 'de, pl;q=0.9, en;q=0.5' })).toBe(
      'pl',
    )
  })

  it('reads a quality written with a space after the semicolon', () => {
    expect(resolveLocale({ acceptLanguage: 'en; q=0.5, pl;q=0.9' })).toBe('pl')
  })
})

describe('clientLocale', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    document.documentElement.lang = ''
  })

  it('follows the language the workspace is showing', () => {
    document.documentElement.lang = 'pl'
    expect(clientLocale()).toBe('pl')
  })

  it('falls back to the browser languages before the page sets one', () => {
    document.documentElement.lang = ''
    expect(clientLocale()).toBe(
      resolveLocale({ acceptLanguage: navigator.languages.join(',') }),
    )
  })

  it('uses the saved cookie before the page sets a language', () => {
    vi.spyOn(document, 'cookie', 'get').mockReturnValue(`${LOCALE_COOKIE}=uk`)
    vi.stubGlobal('navigator', { languages: ['pl'] })

    expect(clientLocale()).toBe('uk')
  })

  it('uses the browser languages when no cookie is saved', () => {
    vi.stubGlobal('navigator', { languages: ['de-DE', 'pl'] })

    expect(clientLocale()).toBe('pl')
  })

  it('is English outside the browser', () => {
    vi.stubGlobal('document', undefined)

    expect(clientLocale()).toBe('en')
  })
})
