import { describe, expect, it } from 'vitest'
import { SUPPORTED_LOCALES } from '../domain.js'
import { FIXED_TEXTS } from './fixed-texts.js'

describe('FIXED_TEXTS', () => {
  it.each(SUPPORTED_LOCALES)('has every fixed text for %s', (locale) => {
    const texts = FIXED_TEXTS[locale]
    for (const key of ['handoff', 'fallback', 'welcome', 'limited'] as const) {
      expect(texts[key]).toEqual(expect.any(String))
      expect(texts[key].length).toBeGreaterThan(0)
    }
  })
})
