import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  initialSettings,
  type SettingsState,
  selectCompactLibrary,
  selectNowPlayingPanel,
  selectSingleKeyShortcuts,
  useSettingsStore,
} from './settingsStore'

describe('useSettingsStore', () => {
  beforeEach(() => {
    useSettingsStore.getState().reset()
  })

  it('starts from the documented defaults', () => {
    expect(useSettingsStore.getState()).toMatchObject(initialSettings)
  })

  it('shows the now-playing panel and enables single-key shortcuts by default', () => {
    expect(initialSettings.nowPlayingPanel).toBe(true)
    expect(initialSettings.singleKeyShortcuts).toBe(true)
    expect(initialSettings.compactLibrary).toBe(false)
  })

  it('is not hydrated until stored settings are applied', async () => {
    vi.resetModules()
    const fresh = await import('./settingsStore')

    expect(fresh.useSettingsStore.getState().hasHydrated).toBe(false)
  })

  it('sets a non-boolean setting', () => {
    useSettingsStore.getState().setSetting('streamingQuality', 'High')

    expect(useSettingsStore.getState().streamingQuality).toBe('High')
  })

  it('toggles a boolean setting', () => {
    expect(useSettingsStore.getState().compactLibrary).toBe(false)

    useSettingsStore.getState().toggleSetting('compactLibrary')

    expect(useSettingsStore.getState().compactLibrary).toBe(true)
  })

  it('marks itself hydrated and applies a stored snapshot', () => {
    useSettingsStore.getState().hydrate({ compactLibrary: true })

    expect(useSettingsStore.getState().compactLibrary).toBe(true)
    expect(useSettingsStore.getState().hasHydrated).toBe(true)
  })

  it('keeps untouched keys when hydrating a partial snapshot', () => {
    useSettingsStore.getState().hydrate({ compactLibrary: true })

    expect(useSettingsStore.getState().language).toBe(initialSettings.language)
  })

  it('restores defaults on reset', () => {
    useSettingsStore.getState().setSetting('streamingQuality', 'Low')

    useSettingsStore.getState().reset()

    expect(useSettingsStore.getState().streamingQuality).toBe('Automatic')
  })
})

describe('settings selectors', () => {
  const state = (overrides: Partial<SettingsState>): SettingsState => ({
    ...useSettingsStore.getState(),
    ...overrides,
  })

  it('select the matching display and keyboard preferences', () => {
    const custom = state({
      compactLibrary: true,
      nowPlayingPanel: false,
      singleKeyShortcuts: false,
    })

    expect(selectCompactLibrary(custom)).toBe(true)
    expect(selectNowPlayingPanel(custom)).toBe(false)
    expect(selectSingleKeyShortcuts(custom)).toBe(false)
    expect(selectNowPlayingPanel(state({ nowPlayingPanel: true }))).toBe(true)
    expect(selectSingleKeyShortcuts(state({ singleKeyShortcuts: true }))).toBe(
      true,
    )
  })
})
