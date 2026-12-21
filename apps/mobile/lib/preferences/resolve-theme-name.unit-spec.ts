import { resolveThemeName } from './resolve-theme-name'

describe('resolveThemeName', () => {
  it.each(['light', 'dark', 'dim'] as const)('keeps an explicit %s theme whatever the OS says', (preference) => {
    expect(resolveThemeName({ preference, systemScheme: 'light' })).toBe(preference)
    expect(resolveThemeName({ preference, systemScheme: 'dark' })).toBe(preference)
  })

  it('follows the OS appearance for system', () => {
    expect(resolveThemeName({ preference: 'system', systemScheme: 'light' })).toBe('light')
    expect(resolveThemeName({ preference: 'system', systemScheme: 'dark' })).toBe('dark')
  })

  it('falls back to dark when the OS appearance is unknown', () => {
    expect(resolveThemeName({ preference: 'system', systemScheme: null })).toBe('dark')
  })
})
