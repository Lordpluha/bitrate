import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountCursor } from './cursor'
import {
  type CursorHarness,
  lastPosition,
  mountCursorHarness,
  moveOver,
  tweens,
} from './cursor.fixture'

vi.mock('gsap', async () => {
  const { fakeQuickTo } = await import('./cursor.fixture')
  return { gsap: { quickTo: fakeQuickTo } }
})

let h: CursorHarness | undefined

const mount = (options: { fine?: boolean; reduce?: boolean } = {}) => {
  h = mountCursorHarness({ mount: mountCursor, ...options })
  return h
}

afterEach(() => {
  h?.teardown()
  h = undefined
})

/** Builds markup inside the landing root and returns the element marked `data-target`. */
const over = (root: HTMLElement, markup: string) => {
  const box = document.createElement('div')
  box.innerHTML = markup
  root.append(box)
  const target = box.querySelector('[data-target]')
  if (!target) throw new Error('markup needs a [data-target] element')
  return target
}

const modeAfterMove = (markup: string) => {
  const { root, cur } = mount()
  moveOver({ target: over(root, markup), x: 10, y: 10 })
  return cur
}

describe('mountCursor: mounting', () => {
  it('draws the ring on fine-pointer screens and marks the page', () => {
    const { cur, part } = mount()
    expect(cur).not.toBeNull()
    expect(cur?.getAttribute('aria-hidden')).toBe('true')
    expect(cur?.classList.contains('m-default')).toBe(true)
    expect(cur?.classList.contains('is-out')).toBe(true)
    for (const cls of ['cur-ring', 'cur-pill', 'cur-beam', 'cur-scrub']) {
      expect(cur?.querySelector(`.${cls}`)).not.toBeNull()
    }
    expect(part('cur-dot')?.parentElement).toBe(cur)
    expect(document.documentElement.classList.contains('has-cursor')).toBe(true)
  })

  it('keeps the system cursor on touch screens', () => {
    const { cur } = mount({ fine: false })
    expect(cur).toBeNull()
    expect(document.documentElement.classList.contains('has-cursor')).toBe(
      false,
    )
  })

  it('labels the pill and the scrub bar from the landing copy', () => {
    const { part } = mount()
    expect(part('cur-pill')?.querySelector('span')?.textContent).toBe(
      'copy:chrome.cursor_play',
    )
    expect(part('cur-scrub')?.querySelector('b')?.textContent).toBe(
      'copy:chrome.cursor_seek',
    )
  })

  it('removes the ring and the page mark on unmount', () => {
    const { cur, dispose } = mount()
    dispose()
    expect(cur?.isConnected).toBe(false)
    expect(document.documentElement.classList.contains('has-cursor')).toBe(
      false,
    )
  })

  it('eases the ring behind the pointer, and snaps it under reduced motion', () => {
    const ringDuration = () => {
      const ring = h?.part('cur-ring')
      return ring ? tweens.get(ring)?.x?.vars.duration : undefined
    }
    mount()
    expect(ringDuration()).toBeGreaterThan(0)
    h?.teardown()
    mount({ reduce: true })
    expect(ringDuration()).toBe(0)
  })
})

describe('mountCursor: modes', () => {
  it.each([
    ['<div data-cursor="text"><i data-target></i></div>', 'm-text'],
    ['<button disabled><i data-target></i></button>', 'm-disabled'],
    ['<div aria-disabled="true"><i data-target></i></div>', 'm-disabled'],
    ['<input type="range" data-target />', 'm-scrub'],
    ['<div class="prog"><i data-target></i></div>', 'm-scrub'],
    ['<input type="text" data-target />', 'm-text'],
    ['<textarea data-target></textarea>', 'm-text'],
    ['<div class="drag-zone"><i data-target></i></div>', 'm-drag'],
    ['<div class="ball" data-target></div>', 'm-drag'],
    ['<div class="thumb"><i data-target></i></div>', 'm-hide'],
    ['<div class="cover"><i data-target></i></div>', 'm-play'],
    ['<div class="art" data-target></div>', 'm-play'],
    ['<a href="#x"><i data-target></i></a>', 'm-hover'],
    ['<div role="tab" data-target></div>', 'm-hover'],
    ['<div class="magnetic" data-target></div>', 'm-hover'],
  ])('%s switches the ring to %s', (markup, mode) => {
    const cur = modeAfterMove(markup)
    expect(cur?.classList.contains(mode)).toBe(true)
    expect(cur?.classList.contains('m-default')).toBe(false)
    expect(cur?.classList.contains('is-out')).toBe(false)
  })

  it('stays in the default mode over plain content', () => {
    const cur = modeAfterMove('<p data-target>text</p>')
    expect(cur?.classList.contains('m-default')).toBe(true)
  })

  it('an explicit data-cursor wins over what the element looks like', () => {
    const cur = modeAfterMove(
      '<button data-cursor="drag"><i data-target></i></button>',
    )
    expect(cur?.classList.contains('m-drag')).toBe(true)
    expect(cur?.classList.contains('m-hover')).toBe(false)
  })

  it('returns to the default mode when the pointer leaves for a non-element target', () => {
    const { root, cur } = mount()
    moveOver({ target: over(root, '<button data-target></button>') })
    expect(cur?.classList.contains('m-hover')).toBe(true)
    moveOver({ target: window })
    expect(cur?.classList.contains('m-default')).toBe(true)
    expect(cur?.classList.contains('m-hover')).toBe(false)
  })

  it('swaps one mode class for the next', () => {
    const { root, cur } = mount()
    moveOver({ target: over(root, '<button data-target></button>') })
    moveOver({ target: over(root, '<div class="thumb" data-target></div>') })
    expect(cur?.classList.contains('m-hide')).toBe(true)
    expect(cur?.classList.contains('m-hover')).toBe(false)
  })

  it('ignores pen and touch moves', () => {
    const { root, cur, part } = mount()
    moveOver({
      target: over(root, '<button data-target></button>'),
      x: 40,
      y: 40,
      pointerType: 'touch',
    })
    expect(cur?.classList.contains('is-out')).toBe(true)
    expect(cur?.classList.contains('m-default')).toBe(true)
    expect(lastPosition(part('cur-ring')).x).toBeUndefined()
  })
})
