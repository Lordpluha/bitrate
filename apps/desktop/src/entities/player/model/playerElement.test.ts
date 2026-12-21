import type { BitratePlayerElement } from '@bitrate/player/contract'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getPlayerElement, registerPlayerElement, subscribePlayerElement } from './playerElement'

const makeElement = (): BitratePlayerElement => document.createElement('bitrate-player')

afterEach(() => registerPlayerElement(null))

describe('playerElement', () => {
  it('has no element before one is registered', () => {
    expect(getPlayerElement()).toBeNull()
  })

  it('returns the registered element', () => {
    const element = makeElement()
    registerPlayerElement(element)
    expect(getPlayerElement()).toBe(element)
  })

  it('forgets the element once it unmounts', () => {
    registerPlayerElement(makeElement())
    registerPlayerElement(null)
    expect(getPlayerElement()).toBeNull()
  })

  it('calls a new subscriber with the current element at once', () => {
    const element = makeElement()
    registerPlayerElement(element)
    const listener = vi.fn()
    const unsubscribe = subscribePlayerElement(listener)
    expect(listener).toHaveBeenCalledWith(element)
    unsubscribe()
  })

  it('notifies subscribers whenever the element changes', () => {
    const listener = vi.fn()
    const unsubscribe = subscribePlayerElement(listener)
    const element = makeElement()
    registerPlayerElement(element)
    registerPlayerElement(null)
    expect(listener.mock.calls).toEqual([[null], [element], [null]])
    unsubscribe()
  })

  it('stops notifying after unsubscribe', () => {
    const listener = vi.fn()
    subscribePlayerElement(listener)()
    registerPlayerElement(makeElement())
    expect(listener).toHaveBeenCalledOnce()
  })
})
