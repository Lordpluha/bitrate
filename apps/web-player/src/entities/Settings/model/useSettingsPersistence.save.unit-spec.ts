import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'

import { initialSettings, useSettingsStore } from './settingsStore'
import { useSettingsPersistence } from './useSettingsPersistence'

const STORAGE_KEY = 'bitrate-settings'

const readStored = (): unknown => {
  const raw = localStorage.getItem(STORAGE_KEY)
  return raw === null ? null : JSON.parse(raw)
}

describe('useSettingsPersistence — saving', () => {
  beforeEach(() => {
    localStorage.clear()
    window.history.replaceState(null, '', '/')
    useSettingsStore.setState({ ...initialSettings, hasHydrated: false })
  })

  it('writes nothing on mount on a page whose URL fixes no language', () => {
    renderHook(() => useSettingsPersistence())

    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
  })

  it('saves the language of a localised landing page right away', () => {
    window.history.replaceState(null, '', '/uk')

    renderHook(() => useSettingsPersistence())

    expect(readStored()).toEqual({ ...initialSettings, language: 'uk' })
  })

  it('mirrors later changes as a snapshot of the preferences only', () => {
    renderHook(() => useSettingsPersistence())

    act(() => useSettingsStore.getState().setSetting('compactLibrary', true))

    expect(readStored()).toEqual({ ...initialSettings, compactLibrary: true })
  })

  it('does not write changes while the store is not hydrated', () => {
    renderHook(() => useSettingsPersistence())

    act(() =>
      useSettingsStore.setState({ compactLibrary: true, hasHydrated: false }),
    )

    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
  })

  it('stops mirroring changes after unmount', () => {
    const { unmount } = renderHook(() => useSettingsPersistence())
    unmount()

    act(() => useSettingsStore.getState().setSetting('compactLibrary', true))

    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
  })
})
