import { colorThemes } from '@/constants/theme'
import { useColorScheme } from '@/hooks/use-color-scheme'
import type { ThemePreference } from '@/lib/preferences/preferences-store'

import { useTheme } from './use-theme'

type FakePreferences = { theme: ThemePreference; locale: 'system' }

let mockPreferences: FakePreferences

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: jest.fn() }))
jest.mock('@/lib/preferences/preferences-store', () => ({
  usePreferencesStore: <T>(select: (state: FakePreferences) => T): T => select(mockPreferences),
}))

const colorScheme = jest.mocked(useColorScheme)

describe('useTheme', () => {
  beforeEach(() => {
    colorScheme.mockReset().mockReturnValue('dark')
    mockPreferences = { theme: 'system', locale: 'system' }
  })

  it('uses the light palette and reports a light theme when the user chose light', () => {
    mockPreferences.theme = 'light'

    expect(useTheme()).toEqual({ name: 'light', colors: colorThemes.light, isDark: false })
  })

  it('treats dim as a dark theme', () => {
    mockPreferences.theme = 'dim'

    expect(useTheme()).toEqual({ name: 'dim', colors: colorThemes.dim, isDark: true })
  })

  it('reports dark for the dark theme', () => {
    mockPreferences.theme = 'dark'
    colorScheme.mockReturnValue('light')

    expect(useTheme()).toEqual({ name: 'dark', colors: colorThemes.dark, isDark: true })
  })

  it('follows a light OS appearance when the user chose system', () => {
    colorScheme.mockReturnValue('light')

    expect(useTheme()).toEqual({ name: 'light', colors: colorThemes.light, isDark: false })
  })
})
