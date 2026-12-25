import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { useThemeStore } from './useThemeStore'

const STORAGE_KEY = 'bitrate-theme'

/** The state right after import: nothing stored, so the default theme. */
const initial = useThemeStore.getState()

const html = () => document.documentElement

/** Stores `theme` the way the store persists it, then reloads it as on launch. */
const launchWithStored = async (theme: unknown) => {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ state: { theme }, version: 0 }))
  await useThemeStore.persist.rehydrate()
}

beforeEach(() => {
  useThemeStore.setState(initial, true)
  window.localStorage.clear()
  html().className = ''
  html().style.colorScheme = ''
})

afterEach(() => {
  window.localStorage.clear()
})

describe('useThemeStore', () => {
  it('starts on the dark theme', () => {
    expect(initial.theme).toBe('dark')
    expect(typeof initial.setTheme).toBe('function')
  })

  it('switches the theme and paints the document with it', () => {
    useThemeStore.getState().setTheme('light')

    expect(useThemeStore.getState().theme).toBe('light')
    expect(html().classList.contains('light')).toBe(true)
    expect(html().style.colorScheme).toBe('light')
  })

  it('remembers the chosen theme across launches', () => {
    useThemeStore.getState().setTheme('dim')

    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null')
    expect(stored?.state?.theme).toBe('dim')
  })

  it('restores a stored theme and applies it to the document', async () => {
    await launchWithStored('light')

    expect(useThemeStore.getState().theme).toBe('light')
    expect(typeof useThemeStore.getState().setTheme).toBe('function')
    expect(html().classList.contains('light')).toBe(true)
    expect(html().classList.contains('dark')).toBe(false)
  })

  it('falls back to the default for a stored theme the app does not ship', async () => {
    useThemeStore.setState({ theme: 'dim' })

    await launchWithStored('sepia')

    expect(useThemeStore.getState().theme).toBe('dark')
    expect(html().classList.contains('dark')).toBe(true)
  })

  it('falls back to the default when nothing is stored', async () => {
    // `setState` goes through persist and stores `light`; clear it so nothing is stored.
    useThemeStore.setState({ theme: 'light' })
    window.localStorage.clear()

    await useThemeStore.persist.rehydrate()

    expect(useThemeStore.getState().theme).toBe('dark')
    expect(typeof useThemeStore.getState().setTheme).toBe('function')
    expect(html().classList.contains('dark')).toBe(true)
  })

  it('still paints the default theme when the stored data is unreadable', async () => {
    html().classList.add('light')
    window.localStorage.setItem(STORAGE_KEY, '{not json')

    await expect(Promise.resolve(useThemeStore.persist.rehydrate())).resolves.toBeUndefined()
    expect(html().classList.contains('dark')).toBe(true)
    expect(html().classList.contains('light')).toBe(false)
  })
})
