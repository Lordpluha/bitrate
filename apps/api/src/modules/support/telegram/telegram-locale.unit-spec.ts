import { describe, expect, it } from '@jest/globals'
import { telegramLocale } from './telegram-locale'

describe('telegramLocale', () => {
  it.each([
    ['uk', 'uk'],
    ['uk-UA', 'uk'],
    ['pl', 'pl'],
    ['pl-PL', 'pl'],
    ['en-GB', 'en'],
    ['de', 'en'],
    [undefined, 'en'],
  ] as const)('maps the Telegram language %s to the %s support locale', (code, locale) => {
    expect(telegramLocale(code)).toBe(locale)
  })
})
