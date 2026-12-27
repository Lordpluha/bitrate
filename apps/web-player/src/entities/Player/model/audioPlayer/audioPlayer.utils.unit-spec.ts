import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isSlowNetwork, sessionPositionStore } from './audioPlayer.utils'

type TestConnection = {
  effectiveType?: string
  saveData?: boolean
}

const STORAGE_KEY = 'bitrate-player-position:playlist-1:track-1:0'

const setConnection = (connection: TestConnection | undefined) => {
  Object.defineProperty(navigator, 'connection', {
    configurable: true,
    value: connection,
  })
}

describe('isSlowNetwork', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    setConnection(undefined)
  })

  it('treats a browser without the Network Information API as fast', () => {
    setConnection(undefined)

    expect(isSlowNetwork()).toBe(false)
  })

  it('treats a runtime without navigator as fast', () => {
    vi.stubGlobal('navigator', undefined)

    expect(isSlowNetwork()).toBe(false)
  })

  it('treats data saver as slow even on a fast connection', () => {
    setConnection({ effectiveType: '4g', saveData: true })

    expect(isSlowNetwork()).toBe(true)
  })

  it('treats a fast connection without data saver as fast', () => {
    setConnection({ effectiveType: '4g', saveData: false })

    expect(isSlowNetwork()).toBe(false)
  })

  it.each(['slow-2g', '2g', '3g'])('treats %s as slow', (effectiveType) => {
    setConnection({ effectiveType })

    expect(isSlowNetwork()).toBe(true)
  })
})

describe('sessionPositionStore', () => {
  beforeEach(() => {
    sessionStorage.clear()
  })

  it('restores a saved resume position', () => {
    sessionPositionStore.save('playlist-1:track-1:0', 42.5)

    expect(sessionStorage.getItem(STORAGE_KEY)).toBe('42.5')
    expect(sessionPositionStore.restore('playlist-1:track-1:0')).toBe(42.5)
  })

  it('forgets a removed position', () => {
    sessionPositionStore.save('playlist-1:track-1:0', 42.5)
    sessionPositionStore.remove('playlist-1:track-1:0')

    expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull()
    expect(sessionPositionStore.restore('playlist-1:track-1:0')).toBeNull()
  })

  it('restores nothing for a key that was never saved', () => {
    expect(sessionPositionStore.restore('playlist-1:track-1:0')).toBeNull()
  })

  it.each([
    ['zero', '0'],
    ['a negative position', '-3'],
    ['a non-numeric value', 'abc'],
    ['an infinite value', 'Infinity'],
  ])('restores nothing for %s', (_label, stored) => {
    sessionStorage.setItem(STORAGE_KEY, stored)

    expect(sessionPositionStore.restore('playlist-1:track-1:0')).toBeNull()
  })
})
