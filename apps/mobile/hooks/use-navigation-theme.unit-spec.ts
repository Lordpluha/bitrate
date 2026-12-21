import { DarkTheme, DefaultTheme } from 'expo-router'

import { colorThemes } from '@/constants/theme'

import { useNavigationTheme } from './use-navigation-theme'
import { useTheme } from './use-theme'

jest.mock('expo-router', () => {
  const fonts = (name: string) => ({ regular: { fontFamily: name, fontWeight: '400' } })
  const colors = (prefix: string) => ({
    primary: `${prefix}-primary`,
    background: `${prefix}-background`,
    card: `${prefix}-card`,
    text: `${prefix}-text`,
    border: `${prefix}-border`,
    notification: `${prefix}-notification`,
  })
  return {
    DefaultTheme: { dark: false, colors: colors('default'), fonts: fonts('default') },
    DarkTheme: { dark: true, colors: colors('dark'), fonts: fonts('dark') },
  }
})
jest.mock('./use-theme', () => ({ useTheme: jest.fn() }))

const theme = jest.mocked(useTheme)

describe('useNavigationTheme', () => {
  afterEach(() => {
    theme.mockReset()
  })

  it('paints the dark navigation theme with the active roles', () => {
    const colors = colorThemes.dark
    theme.mockReturnValue({ name: 'dark', colors, isDark: true })

    const navigation = useNavigationTheme()

    expect(navigation.dark).toBe(true)
    expect(navigation.fonts).toBe(DarkTheme.fonts)
    expect(navigation.colors).toEqual({
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.text,
      border: colors.border,
      notification: colors.destructive,
    })
  })

  it('starts from the default navigation theme for a light theme', () => {
    const colors = colorThemes.light
    theme.mockReturnValue({ name: 'light', colors, isDark: false })

    const navigation = useNavigationTheme()

    expect(navigation.dark).toBe(false)
    expect(navigation.fonts).toBe(DefaultTheme.fonts)
    expect(navigation.colors.background).toBe(colors.background)
  })
})
