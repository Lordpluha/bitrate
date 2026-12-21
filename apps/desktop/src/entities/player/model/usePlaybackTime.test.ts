import type { BitratePlayerElement } from '@bitrate/player/contract'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { registerPlayerElement } from './playerElement'
import { usePlaybackTime } from './usePlaybackTime'

type FakeElement = {
  element: BitratePlayerElement
  reads: () => number
  seekTo: (s: number) => void
}

const makeElement = (initialTime: number): FakeElement => {
  let currentTime = initialTime
  let reads = 0
  const element = document.createElement('bitrate-player')
  Object.defineProperty(element, 'state', {
    get: () => {
      reads += 1
      return { currentTime }
    },
  })
  return {
    element,
    reads: () => reads,
    seekTo: (seconds) => {
      currentTime = seconds
    },
  }
}

let seconds: number | undefined
let root: Root | undefined

const Probe = () => {
  seconds = usePlaybackTime()
  return null
}

const mount = () => {
  root = createRoot(document.createElement('div'))
  act(() => root?.render(createElement(Probe)))
}

const unmount = () => {
  act(() => root?.unmount())
  root = undefined
}

const tick = () => {
  act(() => {
    vi.advanceTimersByTime(250)
  })
}

beforeEach(() => {
  Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true)
  vi.useFakeTimers()
})

afterEach(() => {
  unmount()
  act(() => registerPlayerElement(null))
  seconds = undefined
  vi.useRealTimers()
})

describe('usePlaybackTime', () => {
  it('follows the playing element position', () => {
    const fake = makeElement(12)
    registerPlayerElement(fake.element)
    mount()
    expect(seconds).toBe(0)
    tick()
    expect(seconds).toBe(12)
    fake.seekTo(13)
    tick()
    expect(seconds).toBe(13)
  })

  it('stays at zero until an element mounts, then follows it', () => {
    mount()
    tick()
    expect(seconds).toBe(0)
    const fake = makeElement(5)
    act(() => registerPlayerElement(fake.element))
    tick()
    expect(seconds).toBe(5)
  })

  it('stops reading an element once it unmounts', () => {
    const fake = makeElement(3)
    registerPlayerElement(fake.element)
    mount()
    tick()
    act(() => registerPlayerElement(null))
    fake.seekTo(9)
    tick()
    expect(seconds).toBe(3)
  })

  it('stops reading when the screen closes', () => {
    const fake = makeElement(3)
    registerPlayerElement(fake.element)
    mount()
    tick()
    unmount()
    const readsAfterClose = fake.reads()
    tick()
    expect(fake.reads()).toBe(readsAfterClose)
  })

  it('ignores elements that mount after the screen closed', () => {
    mount()
    unmount()
    const fake = makeElement(4)
    registerPlayerElement(fake.element)
    tick()
    expect(fake.reads()).toBe(0)
  })
})
