import { renderHook } from '@/hooks/use-debounced-value.fixture'

import { useEngineProgress } from './use-engine-progress.web'

class MockAudio {
  currentTime = 0
  duration = Number.NaN
  readonly listeners = new Map<string, Set<() => void>>()

  addEventListener(type: string, listener: () => void): void {
    const set = this.listeners.get(type) ?? new Set()
    set.add(listener)
    this.listeners.set(type, set)
  }

  removeEventListener(type: string, listener: () => void): void {
    this.listeners.get(type)?.delete(listener)
  }

  emit(type: string): void {
    for (const listener of this.listeners.get(type) ?? []) listener()
  }

  listenerCount(): number {
    let count = 0
    for (const set of this.listeners.values()) count += set.size
    return count
  }
}

let mockAudio = new MockAudio()

/** Declared outside the factory: jest-hoist rejects a type alias declared inside it. */
type MockInitial<S> = S | (() => S)

/** The shared fake runtime stores `useState`'s argument as is; this hook passes a lazy initializer. */
jest.mock('react', () => {
  const { fakeHooks } = jest.requireActual<typeof import('@/hooks/use-debounced-value.fixture')>(
    '@/hooks/use-debounced-value.fixture',
  )
  const isLazy = <S>(initial: MockInitial<S>): initial is () => S => typeof initial === 'function'
  const useState = <S>(initial: MockInitial<S>) => fakeHooks.useState(isLazy(initial) ? initial() : initial)
  return { ...jest.requireActual<typeof import('react')>('react'), useEffect: fakeHooks.useEffect, useState }
})
jest.mock('./web-audio', () => ({ webAudio: () => mockAudio }))

const render = () => renderHook(() => useEngineProgress(), undefined)

describe('useEngineProgress (web)', () => {
  beforeEach(() => {
    mockAudio = new MockAudio()
  })

  it('starts from the element position and duration', () => {
    mockAudio.currentTime = 7
    mockAudio.duration = 200
    expect(render().current).toEqual({ positionSec: 7, durationSec: 200 })
  })

  it.each([Number.NaN, Number.POSITIVE_INFINITY])('reads an unknown duration (%p) as 0', (duration) => {
    mockAudio.currentTime = 3
    mockAudio.duration = duration
    expect(render().current).toEqual({ positionSec: 3, durationSec: 0 })
  })

  it('follows the position on timeupdate', () => {
    const hook = render()
    mockAudio.currentTime = 42
    mockAudio.emit('timeupdate')
    expect(hook.current.positionSec).toBe(42)
  })

  it('follows the duration on durationchange', () => {
    const hook = render()
    mockAudio.duration = 321
    mockAudio.emit('durationchange')
    expect(hook.current.durationSec).toBe(321)
  })

  it('stops listening once unmounted', () => {
    const hook = render()
    hook.unmount()
    expect(mockAudio.listenerCount()).toBe(0)
    mockAudio.currentTime = 99
    mockAudio.duration = 99
    mockAudio.emit('timeupdate')
    mockAudio.emit('durationchange')
    expect(hook.current).toEqual({ positionSec: 0, durationSec: 0 })
  })
})
