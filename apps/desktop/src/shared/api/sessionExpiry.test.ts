import { describe, expect, it, vi } from 'vitest'
import { notifySessionExpired, onSessionExpired } from './sessionExpiry'

describe('sessionExpiry', () => {
  it('notifies every subscriber', () => {
    const first = vi.fn()
    const second = vi.fn()
    const offFirst = onSessionExpired(first)
    const offSecond = onSessionExpired(second)
    notifySessionExpired()
    offFirst()
    offSecond()
    expect(first).toHaveBeenCalledOnce()
    expect(second).toHaveBeenCalledOnce()
  })

  it('stops notifying a subscriber after it unsubscribes', () => {
    const listener = vi.fn()
    const unsubscribe = onSessionExpired(listener)
    unsubscribe()
    notifySessionExpired()
    expect(listener).not.toHaveBeenCalled()
  })
})
