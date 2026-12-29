import { afterEach, describe, expect, it, vi } from 'vitest'
import { readVolume, storeVolume } from './volume'

const KEY = 'bitrate.artist-preview-volume.v1'

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

describe('readVolume', () => {
  it('returns a stored level between 0 and 1', () => {
    localStorage.setItem(KEY, '0.5')
    expect(readVolume()).toBe(0.5)
  })

  it('accepts full volume', () => {
    localStorage.setItem(KEY, '1')
    expect(readVolume()).toBe(1)
  })

  it.each([
    ['nothing stored', null],
    ['zero', '0'],
    ['a negative level', '-0.5'],
    ['a level above 1', '5'],
    ['infinity', 'Infinity'],
    ['garbage', 'loud'],
  ])('falls back to full volume for %s', (_case, stored) => {
    if (stored !== null) localStorage.setItem(KEY, stored)
    expect(readVolume()).toBe(1)
  })

  it('falls back to full volume when storage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied')
    })
    expect(readVolume()).toBe(1)
  })
})

describe('storeVolume', () => {
  it('remembers the level for the next read', () => {
    storeVolume(0.3)
    expect(localStorage.getItem(KEY)).toBe('0.3')
    expect(readVolume()).toBe(0.3)
  })

  it('does not throw when storage is unavailable', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })
    expect(() => storeVolume(0.3)).not.toThrow()
  })
})
