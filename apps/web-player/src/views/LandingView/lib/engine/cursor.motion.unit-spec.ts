import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountCursor } from './cursor'
import {
  type CursorHarness,
  lastPosition,
  mountCursorHarness,
  moveOver,
  setBox,
} from './cursor.fixture'

vi.mock('gsap', async () => {
  const { fakeQuickTo } = await import('./cursor.fixture')
  return { gsap: { quickTo: fakeQuickTo } }
})

let h: CursorHarness

afterEach(() => {
  h.teardown()
})

const mount = () => {
  h = mountCursorHarness({ mount: mountCursor })
  return h
}

/** Appends `markup` to the landing root (or to `parent`) and returns its element. */
const add = (markup: string, parent?: Element) => {
  const host = parent ?? h.root
  host.insertAdjacentHTML('beforeend', markup)
  const el = host.lastElementChild
  if (!el) throw new Error('nothing was added')
  return el
}

const ring = () => lastPosition(h.part('cur-ring'))

describe('mountCursor: magnet', () => {
  /** A 40×20 button centred on (120, 60); the pointer is at (200, 100). */
  const pointerOverSmallButton = () => {
    mount()
    const button = add('<button></button>')
    setBox({ el: button, left: 100, top: 50, width: 40, height: 20 })
    moveOver({ target: button, x: 200, y: 100 })
  }

  it('pulls the ring a quarter of the way towards a small target centre', () => {
    pointerOverSmallButton()
    expect(ring()).toEqual({ x: 180, y: 90 })
  })

  it('keeps the exact parts on the pointer itself', () => {
    pointerOverSmallButton()
    for (const cls of ['cur-pill', 'cur-beam', 'cur-scrub', 'cur-dot']) {
      expect(lastPosition(h.part(cls))).toEqual({ x: 200, y: 100 })
    }
  })

  it('pulls towards a hover target named by data-cursor', () => {
    mount()
    const tagged = add('<div data-cursor="hover"><i></i></div>')
    setBox({ el: tagged, left: 0, top: 0, width: 100, height: 100 })
    const inner = tagged.querySelector('i')
    if (!inner) throw new Error('missing inner')
    moveOver({ target: inner, x: 10, y: 10 })
    expect(ring()).toEqual({ x: 20, y: 20 })
  })

  it.each([
    ['too wide', 260, 20],
    ['too tall', 40, 120],
  ])('does not pull towards a target that is %s', (_, width, height) => {
    mount()
    const button = add('<button></button>')
    setBox({ el: button, left: 0, top: 0, width, height })
    moveOver({ target: button, x: 200, y: 100 })
    expect(ring()).toEqual({ x: 200, y: 100 })
  })

  it('pulls towards targets just under the size limit', () => {
    mount()
    const button = add('<button></button>')
    setBox({ el: button, left: 0, top: 0, width: 259, height: 119 })
    moveOver({ target: button, x: 0, y: 0 })
    expect(ring().x).toBeCloseTo(259 / 2 / 4)
    expect(ring().y).toBeCloseTo(119 / 2 / 4)
  })

  it('does not pull outside the hover mode', () => {
    mount()
    const cover = add('<div class="cover"></div>')
    setBox({ el: cover, left: 100, top: 50, width: 40, height: 20 })
    moveOver({ target: cover, x: 200, y: 100 })
    expect(ring()).toEqual({ x: 200, y: 100 })
  })
})

describe('mountCursor: target box', () => {
  const parentWithBox = () => {
    mount()
    const row = add('<div></div>')
    setBox({ el: row, left: 0, top: 0, width: 200, height: 100 })
    return row
  }

  it('uses the nearest ancestor box for a box-less (display: contents) target', () => {
    const button = add('<button></button>', parentWithBox())
    moveOver({ target: button, x: 20, y: 10 })
    expect(ring()).toEqual({ x: 40, y: 20 })
  })

  it('uses the target box when it has only a width', () => {
    const button = add('<button></button>', parentWithBox())
    setBox({ el: button, left: 40, top: 0, width: 40, height: 0 })
    moveOver({ target: button, x: 20, y: 10 })
    expect(ring()).toEqual({ x: 30, y: 7.5 })
  })

  it('uses the target box when it has only a height', () => {
    const button = add('<button></button>', parentWithBox())
    setBox({ el: button, left: 0, top: 40, width: 0, height: 40 })
    moveOver({ target: button, x: 20, y: 10 })
    expect(ring()).toEqual({ x: 15, y: 22.5 })
  })
})

describe('mountCursor: play label', () => {
  const label = () => h.part('cur-pill')?.querySelector('span')?.textContent

  it('shows the cover label, then the default one on an unlabelled cover', () => {
    mount()
    moveOver({ target: add('<div class="cover" data-cursor-label="Preview">') })
    expect(label()).toBe('Preview')
    moveOver({ target: add('<div class="cover"></div>') })
    expect(label()).toBe('copy:chrome.cursor_play')
  })

  it('keeps the label while over targets that are not playable', () => {
    mount()
    moveOver({ target: add('<div class="cover" data-cursor-label="Preview">') })
    moveOver({ target: add('<button data-cursor-label="Other"></button>') })
    expect(label()).toBe('Preview')
  })
})

describe('mountCursor: press and leave', () => {
  it('marks presses until the button is released', () => {
    const { cur } = mount()
    window.dispatchEvent(new Event('pointerdown'))
    expect(cur?.classList.contains('is-press')).toBe(true)
    window.dispatchEvent(new Event('pointerup'))
    expect(cur?.classList.contains('is-press')).toBe(false)
  })

  it('hides when the pointer leaves the page or the window loses focus', () => {
    const { cur, root } = mount()
    moveOver({ target: root })
    document.dispatchEvent(new Event('pointerleave'))
    expect(cur?.classList.contains('is-out')).toBe(true)
    moveOver({ target: root })
    window.dispatchEvent(new Event('blur'))
    expect(cur?.classList.contains('is-out')).toBe(true)
  })

  it('stops listening after unmount', () => {
    const { cur, root, dispose } = mount()
    moveOver({ target: root })
    dispose()
    window.dispatchEvent(new Event('pointerdown'))
    document.dispatchEvent(new Event('pointerleave'))
    expect(cur?.classList.contains('is-press')).toBe(false)
    expect(cur?.classList.contains('is-out')).toBe(false)
    window.dispatchEvent(new Event('blur'))
    expect(cur?.classList.contains('is-out')).toBe(false)
  })
})
