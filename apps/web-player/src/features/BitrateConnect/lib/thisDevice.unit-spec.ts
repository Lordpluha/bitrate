import { afterEach, describe, expect, it, vi } from 'vitest'
import { readThisDeviceId, writeThisDeviceId } from './thisDevice'

const blockStorage = () => {
  const blocked = () => {
    throw new DOMException('Storage is blocked', 'SecurityError')
  }
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked)
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked)
}

describe('this device id', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    window.localStorage.clear()
  })

  it('is null before this browser registers', () => {
    expect(readThisDeviceId()).toBeNull()
  })

  it('reads back the id this browser saved', () => {
    writeThisDeviceId('device-1')

    expect(readThisDeviceId()).toBe('device-1')
  })

  it('is null when storage is blocked, and saving does not throw', () => {
    blockStorage()

    expect(() => writeThisDeviceId('device-1')).not.toThrow()
    expect(readThisDeviceId()).toBeNull()
  })
})
