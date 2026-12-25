import { describe, expect, it } from 'vitest'
import { DEFAULT_THEME, isTheme, THEMES } from './themes'

describe('isTheme', () => {
  it.each(THEMES)('accepts the shipped theme %s', (theme) => {
    expect(isTheme(theme)).toBe(true)
  })

  it.each(['blue', 'Dark', '', undefined, null, 0])('rejects %s, which is not a theme', (value) => {
    expect(isTheme(value)).toBe(false)
  })

  it('treats the default as a theme', () => {
    expect(isTheme(DEFAULT_THEME)).toBe(true)
  })
})
