import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  parseStored,
  parseWorkspaceTheme,
  readStored,
  readWorkspaceTheme,
  workspaceDensities,
  workspaceDensityStorageKey,
  workspaceThemeStorageKey,
} from './workspaceTheme'

function breakStorage() {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('storage disabled')
  })
}

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

describe('stored preference parsing', () => {
  it('returns the stored option when it is one of the options', () => {
    expect(parseStored(['comfortable', 'compact'], 'compact')).toBe('compact')
  })

  it('falls back to the first option for an unknown or missing value', () => {
    expect(parseStored(['comfortable', 'compact'], 'huge')).toBe('comfortable')
    expect(parseStored(['comfortable', 'compact'], null)).toBe('comfortable')
  })

  it('reads a stored option from local storage', () => {
    localStorage.setItem(workspaceDensityStorageKey, 'compact')
    expect(readStored(workspaceDensities, workspaceDensityStorageKey)).toBe(
      'compact',
    )
  })

  it('falls back to the first option when storage is unavailable', () => {
    breakStorage()
    expect(readStored(workspaceDensities, workspaceDensityStorageKey)).toBe(
      'comfortable',
    )
  })
})

describe('workspace theme parsing', () => {
  it('returns a known theme', () => {
    expect(parseWorkspaceTheme('light')).toBe('light')
    expect(parseWorkspaceTheme('dark', 'light')).toBe('dark')
  })

  it('falls back for an unknown or missing theme', () => {
    expect(parseWorkspaceTheme('sepia')).toBe('dim')
    expect(parseWorkspaceTheme(null, 'light')).toBe('light')
  })

  it('reads the stored theme from local storage', () => {
    localStorage.setItem(workspaceThemeStorageKey, 'light')
    expect(readWorkspaceTheme('dark')).toBe('light')
  })

  it('returns the fallback when storage is unavailable', () => {
    breakStorage()
    expect(readWorkspaceTheme('light')).toBe('light')
    expect(readWorkspaceTheme()).toBe('dim')
  })
})
