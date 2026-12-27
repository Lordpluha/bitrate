import { usePlayerStore } from '@entities/Player'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  pressKey,
  renderPlayerHotkeys,
  stubScroll,
} from './usePlayerHotkeys.fixture'

/** Bound once, before any spy, so stubbing twice in one test cannot make the spy call itself. */
const realGetComputedStyle = window.getComputedStyle.bind(window)

/**
 * A focused area inside the page; the page itself cannot scroll. jsdom's CSS parser drops
 * some overflow values (such as `overlay`), so the area's computed overflow is stubbed.
 */
const mountArea = (overflowY: string) => {
  const area = document.createElement('div')
  document.body.append(area)
  vi.spyOn(window, 'getComputedStyle').mockImplementation((element) => {
    const style = realGetComputedStyle(element)
    if (element !== area) return style
    return new Proxy(style, {
      get: (target, key) =>
        key === 'overflowY' ? overflowY : Reflect.get(target, key),
    })
  })
  return area
}

describe('usePlayerHotkeys vertical arrows inside a scroll area', () => {
  beforeEach(() => {
    usePlayerStore.getState().reset()
    stubScroll(document.documentElement, {
      clientHeight: 500,
      scrollHeight: 500,
      scrollTop: 0,
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
    document.body.replaceChildren()
  })

  it.each(['auto', 'scroll', 'overlay'])(
    'leaves ArrowDown to an overflow-%s area that can still scroll down',
    (overflowY) => {
      renderPlayerHotkeys()
      const area = mountArea(overflowY)
      stubScroll(area, { clientHeight: 100, scrollHeight: 400, scrollTop: 0 })

      const event = pressKey('ArrowDown', {}, area)

      expect(event.defaultPrevented).toBe(false)
      expect(usePlayerStore.getState().volume).toBe(0.5)
    },
  )

  it('leaves ArrowUp to an area scrolled away from its top', () => {
    renderPlayerHotkeys()
    const area = mountArea('auto')
    stubScroll(area, { clientHeight: 100, scrollHeight: 400, scrollTop: 50 })

    const event = pressKey('ArrowUp', {}, area)

    expect(event.defaultPrevented).toBe(false)
    expect(usePlayerStore.getState().volume).toBe(0.5)
  })

  it('changes the volume when the overflowing area does not scroll', () => {
    renderPlayerHotkeys()
    const area = mountArea('visible')
    stubScroll(area, { clientHeight: 100, scrollHeight: 400, scrollTop: 50 })

    const down = pressKey('ArrowDown', {}, area)
    const up = pressKey('ArrowUp', {}, area)

    expect(down.defaultPrevented).toBe(true)
    expect(up.defaultPrevented).toBe(true)
  })
})

describe('usePlayerHotkeys vertical arrows on the page', () => {
  beforeEach(() => {
    usePlayerStore.getState().reset()
  })

  it('treats a page within a pixel of its end as unscrollable', () => {
    renderPlayerHotkeys()
    stubScroll(document.documentElement, {
      clientHeight: 500,
      scrollHeight: 501,
      scrollTop: 0,
    })

    const event = pressKey('ArrowDown')

    expect(event.defaultPrevented).toBe(true)
    expect(usePlayerStore.getState().volume).toBeCloseTo(0.45)
  })

  it('leaves ArrowUp to a page scrolled away from its top', () => {
    renderPlayerHotkeys()
    stubScroll(document.documentElement, {
      clientHeight: 500,
      scrollHeight: 2000,
      scrollTop: 300,
    })

    const event = pressKey('ArrowUp')

    expect(event.defaultPrevented).toBe(false)
    expect(usePlayerStore.getState().volume).toBe(0.5)
  })
})
