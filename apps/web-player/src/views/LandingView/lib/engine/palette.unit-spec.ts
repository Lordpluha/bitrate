import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  clearTokenCache,
  isLightTheme,
  mixRgb,
  token,
  tokenAlpha,
  tokenSolid,
} from './palette'

/** Computed CSS custom properties the stubbed `getComputedStyle` reports. */
let vars: Record<string, string> = {}

const setToken = (value: string) => {
  vars = { '--color-purple-500': value }
}

beforeEach(() => {
  vars = {}
  clearTokenCache()
  vi.spyOn(window, 'getComputedStyle').mockImplementation(
    () =>
      ({
        getPropertyValue: (prop: string) => vars[prop] ?? '',
      }) as CSSStyleDeclaration,
  )
})

afterEach(() => {
  vi.restoreAllMocks()
  document.documentElement.classList.remove('light')
})

describe('token', () => {
  it('returns the trimmed computed value of the palette variable', () => {
    setToken('  #7c3aed ')
    expect(token('purple-500')).toBe('#7c3aed')
  })

  it('falls back to the brand violet when the variable is unset', () => {
    expect(token('purple-500')).toBe('rgb(124, 58, 237)')
  })
})

describe('tokenSolid', () => {
  it('parses six-digit hex', () => {
    setToken('#102030')
    expect(tokenSolid('purple-500')).toBe('rgb(16,32,48)')
  })

  it('expands three-digit hex, case-insensitively', () => {
    setToken('#aBc')
    expect(tokenSolid('purple-500')).toBe('rgb(170,187,204)')
  })

  it('treats hex with extra digits as a numeric colour, not a truncated hex', () => {
    setToken('#1020304')
    expect(tokenSolid('purple-500')).toBe('rgb(1020304,58,237)')
  })

  it('treats a hex not at the start as a numeric colour', () => {
    setToken('x#102030')
    expect(tokenSolid('purple-500')).toBe('rgb(102030,58,237)')
  })

  it('parses rgb() channels including decimals', () => {
    setToken('rgb(10, 20.5, 30)')
    expect(tokenSolid('purple-500')).toBe('rgb(10,20.5,30)')
  })

  it('fills missing channels with the brand violet', () => {
    setToken('rgb(10)')
    expect(tokenSolid('purple-500')).toBe('rgb(10,58,237)')
  })

  it('uses the brand violet for a value without numbers', () => {
    setToken('red')
    expect(tokenSolid('purple-500')).toBe('rgb(124,58,237)')
  })

  it('uses the brand violet when the variable is unset', () => {
    expect(tokenSolid('purple-500')).toBe('rgb(124,58,237)')
  })
})

describe('tokenAlpha', () => {
  it('returns rgba() of the token with the given alpha', () => {
    setToken('#102030')
    expect(tokenAlpha({ name: 'purple-500', alpha: 0.5 })).toBe(
      'rgba(16,32,48,0.5)',
    )
  })
})

describe('token cache', () => {
  it('keeps a resolved colour until the cache is cleared', () => {
    setToken('#102030')
    expect(tokenSolid('purple-500')).toBe('rgb(16,32,48)')
    setToken('#405060')
    expect(tokenSolid('purple-500')).toBe('rgb(16,32,48)')
    clearTokenCache()
    expect(tokenSolid('purple-500')).toBe('rgb(64,80,96)')
  })

  it('does not cache the fallback of an unstyled DOM', () => {
    expect(tokenSolid('purple-500')).toBe('rgb(124,58,237)')
    setToken('#102030')
    expect(tokenSolid('purple-500')).toBe('rgb(16,32,48)')
  })
})

describe('mixRgb', () => {
  it('blends two colours linearly and rounds the channels', () => {
    expect(mixRgb({ a: 'rgb(10,20,30)', b: 'rgb(110,220,30)', t: 0.25 })).toBe(
      'rgb(35,70,30)',
    )
    expect(mixRgb({ a: '#000', b: '#030303', t: 0.5 })).toBe('rgb(2,2,2)')
  })

  it('returns the first colour at t = 0 and the second at t = 1', () => {
    expect(mixRgb({ a: '#102030', b: '#405060', t: 0 })).toBe('rgb(16,32,48)')
    expect(mixRgb({ a: '#102030', b: '#405060', t: 1 })).toBe('rgb(64,80,96)')
  })
})

describe('isLightTheme', () => {
  it('reports the light class on <html>', () => {
    expect(isLightTheme()).toBe(false)
    document.documentElement.classList.add('light')
    expect(isLightTheme()).toBe(true)
  })
})
