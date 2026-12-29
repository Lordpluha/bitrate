import { isTauri } from '@tauri-apps/api/core'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useBackgroundUpdateChecks } from './useBackgroundUpdateChecks'
import { type UpdateState, useUpdateStore } from './useUpdateStore'

vi.mock('@tauri-apps/api/core', () => ({ isTauri: vi.fn(), invoke: vi.fn() }))

const SIX_HOURS = 6 * 60 * 60 * 1000

const initial = useUpdateStore.getState()
const check = vi.fn<UpdateState['check']>()

const Probe = () => {
  useBackgroundUpdateChecks()
  return null
}

let root: Root | undefined

const mount = () => {
  root = createRoot(document.createElement('div'))
  act(() => root?.render(createElement(Probe)))
}

const unmount = () => {
  act(() => root?.unmount())
  root = undefined
}

beforeEach(() => {
  Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true)
  vi.useFakeTimers()
  check.mockReset().mockResolvedValue()
  useUpdateStore.setState({ check })
})

afterEach(() => {
  unmount()
  vi.useRealTimers()
  useUpdateStore.setState(initial, true)
})

describe('useBackgroundUpdateChecks', () => {
  it('checks in the background at launch and every six hours after', () => {
    vi.mocked(isTauri).mockReturnValue(true)
    mount()
    expect(check).toHaveBeenCalledExactlyOnceWith('background')

    vi.advanceTimersByTime(SIX_HOURS - 1)
    expect(check).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(1)
    expect(check).toHaveBeenCalledTimes(2)
    expect(check).toHaveBeenLastCalledWith('background')
    vi.advanceTimersByTime(SIX_HOURS)
    expect(check).toHaveBeenCalledTimes(3)
  })

  it('stops checking once the app unmounts', () => {
    vi.mocked(isTauri).mockReturnValue(true)
    mount()
    unmount()
    vi.advanceTimersByTime(SIX_HOURS * 2)
    expect(check).toHaveBeenCalledTimes(1)
  })

  it('never checks in a plain browser', () => {
    vi.mocked(isTauri).mockReturnValue(false)
    mount()
    vi.advanceTimersByTime(SIX_HOURS * 2)
    expect(check).not.toHaveBeenCalled()
  })
})
