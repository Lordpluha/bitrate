import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { useShellLayoutStore } from './useShellLayoutStore'

const STORAGE_KEY = 'bitrate-shell-layout'

/** The state right after import: nothing stored, so the default layout. */
const initial = useShellLayoutStore.getState()

type StoredLayout = { state?: { libraryCollapsed?: boolean; nowPlayingHidden?: boolean } }

const readStored = (): StoredLayout | null =>
  JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null')

beforeEach(() => {
  useShellLayoutStore.setState(initial, true)
  window.localStorage.clear()
})

afterEach(() => {
  window.localStorage.clear()
})

describe('useShellLayoutStore', () => {
  it('starts with the library expanded and Now Playing visible', () => {
    expect(initial.libraryCollapsed).toBe(false)
    expect(initial.nowPlayingHidden).toBe(false)
  })

  it('collapses the library and expands it again', () => {
    useShellLayoutStore.getState().toggleLibrary()
    expect(useShellLayoutStore.getState().libraryCollapsed).toBe(true)

    useShellLayoutStore.getState().toggleLibrary()
    expect(useShellLayoutStore.getState().libraryCollapsed).toBe(false)
  })

  it('toggling the library leaves Now Playing alone', () => {
    useShellLayoutStore.getState().toggleLibrary()

    expect(useShellLayoutStore.getState().nowPlayingHidden).toBe(false)
  })

  it('hides Now Playing and shows it again', () => {
    useShellLayoutStore.getState().toggleNowPlaying()
    expect(useShellLayoutStore.getState().nowPlayingHidden).toBe(true)

    useShellLayoutStore.getState().toggleNowPlaying()
    expect(useShellLayoutStore.getState().nowPlayingHidden).toBe(false)
  })

  it('toggling Now Playing leaves the library alone', () => {
    useShellLayoutStore.getState().toggleNowPlaying()

    expect(useShellLayoutStore.getState().libraryCollapsed).toBe(false)
  })

  it('remembers the layout across launches', () => {
    useShellLayoutStore.getState().toggleLibrary()
    useShellLayoutStore.getState().toggleNowPlaying()

    const stored = readStored()
    expect(stored?.state?.libraryCollapsed).toBe(true)
    expect(stored?.state?.nowPlayingHidden).toBe(true)
  })

  it('restores a stored layout on launch', async () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ state: { libraryCollapsed: true, nowPlayingHidden: true }, version: 0 }),
    )

    await useShellLayoutStore.persist.rehydrate()

    expect(useShellLayoutStore.getState().libraryCollapsed).toBe(true)
    expect(useShellLayoutStore.getState().nowPlayingHidden).toBe(true)
    expect(typeof useShellLayoutStore.getState().toggleLibrary).toBe('function')
  })
})
