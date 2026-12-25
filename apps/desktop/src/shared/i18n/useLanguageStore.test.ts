import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { useLanguageStore } from './useLanguageStore'

const STORAGE_KEY = 'bitrate-language'

/** The state right after import: no stored choice, so the OS language (jsdom: en-US). */
const initial = useLanguageStore.getState()

/** Stores `language` the way the store persists it, then reloads it as on launch. */
const launchWithStored = async (value: string) => {
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ state: { language: value }, version: 0 }),
  )
  await useLanguageStore.persist.rehydrate()
}

beforeEach(() => {
  useLanguageStore.setState(initial, true)
  window.localStorage.clear()
  document.documentElement.lang = ''
})

afterEach(() => {
  window.localStorage.clear()
})

describe('useLanguageStore', () => {
  it('starts in the OS language when nothing is stored', () => {
    expect(initial.language).toBe('en')
    expect(typeof initial.setLanguage).toBe('function')
  })

  it('switches the language and the document language together', () => {
    useLanguageStore.getState().setLanguage('pl')

    expect(useLanguageStore.getState().language).toBe('pl')
    expect(document.documentElement.lang).toBe('pl')
  })

  it('remembers the chosen language across launches', () => {
    useLanguageStore.getState().setLanguage('uk')

    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null')
    expect(stored?.state?.language).toBe('uk')
  })

  it('restores a stored language and marks the document with it', async () => {
    await launchWithStored('pl')

    expect(useLanguageStore.getState().language).toBe('pl')
    expect(document.documentElement.lang).toBe('pl')
    expect(typeof useLanguageStore.getState().setLanguage).toBe('function')
  })

  it('ignores a stored language the app does not ship', async () => {
    useLanguageStore.setState({ language: 'uk' })

    await launchWithStored('de')

    expect(useLanguageStore.getState().language).toBe('uk')
    expect(document.documentElement.lang).toBe('uk')
  })

  it('keeps the current language when nothing is stored', async () => {
    useLanguageStore.setState({ language: 'uk' })
    window.localStorage.clear()

    await useLanguageStore.persist.rehydrate()

    expect(useLanguageStore.getState().language).toBe('uk')
    expect(document.documentElement.lang).toBe('uk')
    expect(typeof useLanguageStore.getState().setLanguage).toBe('function')
  })

  it('survives unreadable stored data', async () => {
    window.localStorage.setItem(STORAGE_KEY, '{not json')

    await expect(Promise.resolve(useLanguageStore.persist.rehydrate())).resolves.toBeUndefined()
    expect(useLanguageStore.getState().language).toBe('en')
  })
})
