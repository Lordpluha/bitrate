import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isMotionReduced } from '../lib/landingInteractions'
import {
  removeAnimationStubs,
  renderList,
  setTops,
  stubAnimate,
  stubRowTops,
  stubRunningAnimations,
} from './useListeningReorder.fixture'

vi.mock('../lib/landingInteractions', () => ({
  isMotionReduced: vi.fn(() => false),
}))

const EASING = { duration: 650, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }

beforeEach(() => {
  vi.mocked(isMotionReduced).mockReturnValue(false)
  stubRowTops()
})

afterEach(() => {
  removeAnimationStubs()
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

describe('useListeningReorder period changes', () => {
  it('leaves rows alone on mount and on re-renders of the same period', () => {
    const running = stubRunningAnimations()
    const { animate } = stubAnimate()
    setTops({ a: 0, b: 40 })
    const view = renderList(7, ['a', 'b'])
    view.capture()
    setTops({ a: 40, b: 0 })
    view.update(7, ['b', 'a'])
    expect(running.cancel).not.toHaveBeenCalled()
    expect(animate).not.toHaveBeenCalled()
  })

  it('slides every moved row from its captured position', () => {
    const { animate } = stubAnimate()
    setTops({ a: 0, b: 40 })
    const view = renderList(7, ['a', 'b'])
    view.capture()
    setTops({ a: 40, b: 0 })
    view.update(28, ['b', 'a'])
    expect(animate).toHaveBeenCalledTimes(2)
    const rows = animate.mock.contexts as HTMLElement[]
    const byTrack = (track: string) =>
      animate.mock.calls[
        rows.findIndex((row) => row.dataset.responseTrack === track)
      ]
    expect(byTrack('a')).toEqual([
      [{ transform: 'translateY(-40px)' }, { transform: 'translateY(0)' }],
      EASING,
    ])
    expect(byTrack('b')).toEqual([
      [{ transform: 'translateY(40px)' }, { transform: 'translateY(0)' }],
      EASING,
    ])
  })

  it('cancels running row animations before measuring', () => {
    const running = stubRunningAnimations()
    stubAnimate()
    setTops({ a: 0 })
    const view = renderList(7, ['a'])
    view.update(28)
    expect(running.cancel).toHaveBeenCalledTimes(1)
  })

  it('cancels its slide animations on unmount', () => {
    const { created } = stubAnimate()
    setTops({ a: 0, b: 40 })
    const view = renderList(7, ['a', 'b'])
    view.capture()
    setTops({ a: 40, b: 0 })
    view.update(28, ['b', 'a'])
    view.unmount()
    expect(created).toHaveLength(2)
    for (const animation of created)
      expect(animation.cancel).toHaveBeenCalledTimes(1)
  })
})

describe('useListeningReorder skipped rows', () => {
  it('ignores moves under one pixel but animates a one-pixel move', () => {
    const { animate } = stubAnimate()
    setTops({ a: 10, b: 20 })
    const view = renderList(7, ['a', 'b'])
    view.capture()
    setTops({ a: 10.5, b: 21 })
    view.update(28)
    expect(animate).toHaveBeenCalledTimes(1)
    expect(animate.mock.contexts[0]).toHaveProperty(
      'dataset.responseTrack',
      'b',
    )
    expect(animate.mock.calls[0]?.[0]).toEqual([
      { transform: 'translateY(-1px)' },
      { transform: 'translateY(0)' },
    ])
  })

  it('does not animate rows that were not captured', () => {
    const { animate } = stubAnimate()
    setTops({ a: 0 })
    const view = renderList(7, ['a'])
    view.capture()
    setTops({ a: 0, b: 40 })
    view.update(28, ['a', 'b'])
    expect(animate).not.toHaveBeenCalled()
  })

  it('forgets rows that disappeared before the latest capture', () => {
    const { animate } = stubAnimate()
    setTops({ a: 0, b: 40 })
    const view = renderList(7, ['a', 'b'])
    view.capture()
    view.update(7, ['a'])
    view.capture()
    setTops({ a: 0, b: 80 })
    view.update(28, ['a', 'b'])
    expect(animate).not.toHaveBeenCalled()
  })

  it('does not animate when nothing was captured', () => {
    const { animate } = stubAnimate()
    setTops({ a: 0 })
    const view = renderList(7, ['a'])
    setTops({ a: 40 })
    view.update(28)
    expect(animate).not.toHaveBeenCalled()
  })

  it('does not animate when motion is reduced', () => {
    vi.mocked(isMotionReduced).mockReturnValue(true)
    const running = stubRunningAnimations()
    const { animate } = stubAnimate()
    setTops({ a: 0 })
    const view = renderList(7, ['a'])
    view.capture()
    setTops({ a: 40 })
    view.update(28)
    expect(animate).not.toHaveBeenCalled()
    expect(running.cancel).toHaveBeenCalledTimes(1)
  })

  it('skips rows when the browser has no element animations', () => {
    setTops({ a: 0 })
    const view = renderList(7, ['a'])
    view.capture()
    setTops({ a: 40 })
    expect(() => view.update(28)).not.toThrow()
  })
})

describe('useListeningReorder without a list element', () => {
  it('captures nothing while the list is not attached', () => {
    const { animate } = stubAnimate()
    setTops({ a: 0 })
    const view = renderList(7, ['a'], false)
    expect(() => view.capture()).not.toThrow()
    setTops({ a: 40 })
    view.update(28, ['a'], true)
    expect(animate).not.toHaveBeenCalled()
  })

  it('does nothing when the list detaches before the period changes', () => {
    const { animate } = stubAnimate()
    setTops({ a: 0 })
    const view = renderList(7, ['a'])
    view.capture()
    expect(() => view.update(28, ['a'], false)).not.toThrow()
    expect(animate).not.toHaveBeenCalled()
  })
})
