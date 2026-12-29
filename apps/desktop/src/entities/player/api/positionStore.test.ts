import { afterEach, describe, expect, it } from 'vitest'
import { positionStore } from './positionStore'

afterEach(() => localStorage.clear())

describe('positionStore', () => {
  it('restores a saved position in whole seconds', () => {
    positionStore.save('1:track', 42.9)
    expect(positionStore.restore('1:track')).toBe(42)
  })

  it('keeps positions apart per key', () => {
    positionStore.save('1:a', 10)
    positionStore.save('2:b', 20)
    expect(positionStore.restore('1:a')).toBe(10)
    expect(positionStore.restore('2:b')).toBe(20)
  })

  it('restores nothing for a key never saved', () => {
    expect(positionStore.restore('unknown')).toBeNull()
  })

  it('restores nothing for a play stopped at the very start', () => {
    positionStore.save('1:track', 0.4)
    expect(positionStore.restore('1:track')).toBeNull()
  })

  it('restores nothing for a negative position', () => {
    positionStore.save('1:track', -5)
    expect(positionStore.restore('1:track')).toBeNull()
  })

  it('restores nothing for a stored value that is not a number', () => {
    localStorage.setItem('bitrate-position:1:track', 'garbage')
    expect(positionStore.restore('1:track')).toBeNull()
  })

  it('restores nothing for an infinite stored value', () => {
    localStorage.setItem('bitrate-position:1:track', 'Infinity')
    expect(positionStore.restore('1:track')).toBeNull()
  })

  it('forgets a removed position', () => {
    positionStore.save('1:track', 30)
    positionStore.remove('1:track')
    expect(positionStore.restore('1:track')).toBeNull()
  })

  it('removes only the given key', () => {
    positionStore.save('1:a', 10)
    positionStore.save('2:b', 20)
    positionStore.remove('1:a')
    expect(positionStore.restore('2:b')).toBe(20)
  })
})
