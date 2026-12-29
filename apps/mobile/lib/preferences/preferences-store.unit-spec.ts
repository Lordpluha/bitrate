import AsyncStorage from '@react-native-async-storage/async-storage'

import { usePreferencesStore } from './preferences-store'

const STORAGE_KEY = 'bitrate.preferences'
const initial = usePreferencesStore.getState()
const state = () => usePreferencesStore.getState()

async function stored(): Promise<unknown> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY)
  return raw === null ? null : JSON.parse(raw)
}

beforeEach(async () => {
  usePreferencesStore.setState(initial, true)
  await AsyncStorage.clear()
})

describe('preferences store', () => {
  it('follows the system theme and locale until the user chooses', () => {
    expect(state()).toMatchObject({ theme: 'system', locale: 'system' })
  })

  it('remembers the chosen theme', () => {
    state().setTheme('light')
    expect(state()).toMatchObject({ theme: 'light', locale: 'system' })
  })

  it('remembers the chosen locale', () => {
    state().setLocale('uk')
    expect(state()).toMatchObject({ theme: 'system', locale: 'uk' })
  })

  it('persists only the theme and the locale across launches', async () => {
    state().setTheme('dim')
    state().setLocale('en')
    await expect(stored()).resolves.toMatchObject({ state: { theme: 'dim', locale: 'en' } })
  })
})
