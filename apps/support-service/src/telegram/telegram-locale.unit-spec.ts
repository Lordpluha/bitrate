import { describe, expect, it } from 'vitest'
import { telegramLocale } from './telegram-locale.js'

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
