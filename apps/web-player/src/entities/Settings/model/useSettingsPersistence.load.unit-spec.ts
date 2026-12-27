import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { initialSettings, useSettingsStore } from './settingsStore'
import { useSettingsPersistence } from './useSettingsPersistence'

const STORAGE_KEY = 'bitrate-settings'

const setBrowserLanguages = (
  languages: ReadonlyArray<string> | undefined,
  language = 'en-US',
) => {
  Object.defineProperty(navigator, 'languages', {
    configurable: true,
    value: languages,
  })
  Object.defineProperty(navigator, 'language', {
    configurable: true,
    value: language,
  })
}

const hydrateFrom = (raw: string | null) => {
  if (raw !== null) localStorage.setItem(STORAGE_KEY, raw)
  renderHook(() => useSettingsPersistence())
  return useSettingsStore.getState()
}

describe('useSettingsPersistence — loading', () => {
  beforeEach(() => {
    localStorage.clear()
    window.history.replaceState(null, '', '/')
    setBrowserLanguages(['en-US'])
    useSettingsStore.setState({ ...initialSettings, hasHydrated: false })
  })

  afterEach(() => {
    Reflect.deleteProperty(navigator, 'languages')
    Reflect.deleteProperty(navigator, 'language')
  })

  it('marks the store hydrated after mount', () => {
    expect(hydrateFrom(null).hasHydrated).toBe(true)
  })

  it('takes the language of the localised page the visitor arrived on', () => {
    window.history.replaceState(null, '', '/pl')
    setBrowserLanguages(['uk-UA'])

    expect(hydrateFrom(null).language).toBe('pl')
  })

  it("falls back to the browser's first supported language", () => {
    setBrowserLanguages(['de-DE', 'uk-UA'])

    expect(hydrateFrom(null).language).toBe('uk')
  })

  it('uses navigator.language when the language list is empty or missing', () => {
    setBrowserLanguages([], 'pl-PL')
    expect(hydrateFrom(null).language).toBe('pl')

    useSettingsStore.setState({ ...initialSettings, hasHydrated: false })
    setBrowserLanguages(undefined, 'uk')
    expect(hydrateFrom(null).language).toBe('uk')
  })

  it('stays in English when the browser speaks no supported language', () => {
    useSettingsStore.setState({ language: 'uk' })
    setBrowserLanguages(['de-DE'])

    expect(hydrateFrom(null).language).toBe('en')
  })

  it.each([
    ['a number', '42'],
    ['null', 'null'],
    ['a string', '"pl"'],
  ])('ignores a stored %s and picks the browser language', (_label, raw) => {
    setBrowserLanguages(['uk-UA'])

    expect(hydrateFrom(raw).language).toBe('uk')
  })

  it('restores stored preferences and normalises a legacy language', () => {
    const state = hydrateFrom(
      JSON.stringify({
        compactLibrary: true,
        language: 'Українська (Ukrainian)',
        nowPlayingPanel: false,
        streamingQuality: 'High',
      }),
    )

    expect(state).toMatchObject({
      compactLibrary: true,
      language: 'uk',
      nowPlayingPanel: false,
      singleKeyShortcuts: true,
      streamingQuality: 'High',
    })
  })

  it('picks the browser language when the stored settings have none', () => {
    setBrowserLanguages(['pl'])

    const state = hydrateFrom(JSON.stringify({ compactLibrary: true }))

    expect(state.language).toBe('pl')
    expect(state.compactLibrary).toBe(true)
  })

  it('replaces an unknown streaming quality with the default', () => {
    useSettingsStore.setState({ streamingQuality: 'Low' })

    const state = hydrateFrom(JSON.stringify({ streamingQuality: 'Ultra' }))

    expect(state.streamingQuality).toBe('Automatic')
  })

  it('keeps the defaults when the stored value is not valid JSON', () => {
    const state = hydrateFrom('{broken')

    expect(state.hasHydrated).toBe(true)
    expect(state.language).toBe('en')
  })
})
