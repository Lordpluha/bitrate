import { afterEach, describe, expect, it } from 'vitest'
import { all, createPointerStore, isMobile, must, rnd } from './context'

const initialWidth = window.innerWidth
const initialHeight = window.innerHeight

const resize = (width: number, height: number) => {
  window.innerWidth = width
  window.innerHeight = height
}

const move = (clientX: number, clientY: number) => {
  const e = new MouseEvent('pointermove', {
    clientX,
    clientY,
    cancelable: true,
  })
  return { e, notCancelled: window.dispatchEvent(e) }
}

afterEach(() => resize(initialWidth, initialHeight))

describe('createPointerStore', () => {
  it('starts at the viewport centre', () => {
    const controller = new AbortController()
    const store = createPointerStore({ signal: controller.signal })
    expect(store.nx).toBe(0)
    expect(store.ny).toBe(0)
    controller.abort()
  })

  it('tracks the pointer as a share of the viewport from its centre', () => {
    resize(1000, 500)
    const controller = new AbortController()
    const store = createPointerStore({ signal: controller.signal })
    move(750, 100)
    expect(store.nx).toBeCloseTo(0.25, 12)
    expect(store.ny).toBeCloseTo(-0.3, 12)
    controller.abort()
  })

  it('hands every move to each listener', () => {
    const controller = new AbortController()
    const store = createPointerStore({ signal: controller.signal })
    const seen: string[] = []
    store.listen((e) => seen.push(`a${e.clientX}`))
    store.listen((e) => seen.push(`b${e.clientX}`))
    move(10, 0)
    move(20, 0)
    expect(seen).toEqual(['a10', 'b10', 'a20', 'b20'])
    controller.abort()
  })

  it('never blocks scrolling: listeners cannot cancel the move', () => {
    const controller = new AbortController()
    const store = createPointerStore({ signal: controller.signal })
    store.listen((e) => e.preventDefault())
    expect(move(5, 5).notCancelled).toBe(true)
    controller.abort()
  })

  it('stops listening once the landing unmounts', () => {
    resize(1000, 1000)
    const controller = new AbortController()
    const store = createPointerStore({ signal: controller.signal })
    const seen: number[] = []
    store.listen((e) => seen.push(e.clientX))
    controller.abort()
    move(900, 900)
    expect(seen).toEqual([])
    expect(store.nx).toBe(0)
  })
})

describe('isMobile', () => {
  it('treats windows up to 820px wide as mobile', () => {
    resize(819, 900)
    expect(isMobile()).toBe(true)
    resize(820, 900)
    expect(isMobile()).toBe(true)
    resize(821, 900)
    expect(isMobile()).toBe(false)
  })
})

describe('must', () => {
  const root = document.createElement('div')
  root.innerHTML = '<p class="copy">hi</p><canvas class="stage"></canvas>'

  it('returns the matching element of the expected type', () => {
    const el = must({ root, selector: '.stage', type: HTMLCanvasElement })
    expect(el).toBe(root.querySelector('.stage'))
  })

  it('throws when the element is missing or of another type', () => {
    expect(() =>
      must({ root, selector: '.nope', type: HTMLCanvasElement }),
    ).toThrow('Landing markup is missing .nope')
    expect(() =>
      must({ root, selector: '.copy', type: HTMLCanvasElement }),
    ).toThrow('Landing markup is missing .copy')
  })
})

describe('all', () => {
  it('returns only the matches of the expected type, in document order', () => {
    const root = document.createElement('div')
    root.innerHTML =
      '<canvas class="x" id="a"></canvas><p class="x"></p><canvas class="x" id="b"></canvas>'
    const found = all({ root, selector: '.x', type: HTMLCanvasElement })
    expect(found.map((el) => el.id)).toEqual(['a', 'b'])
  })
})

describe('rnd', () => {
  it('stays within 0 to 1 and is identical between calls', () => {
    for (let i = 0; i < 50; i++)
      for (const seed of [1, 7, 31]) {
        const v = rnd(i, seed)
        expect(v).toBeGreaterThanOrEqual(0)
        expect(v).toBeLessThan(1)
        expect(rnd(i, seed)).toBe(v)
      }
  })

  it('keeps generated layouts identical between releases', () => {
    /* regression pins: changing them reshuffles every landing layout */
    expect(rnd(0, 0)).toBe(0)
    expect(rnd(1, 0)).toBeCloseTo(0.92169, 5)
    expect(rnd(0, 1)).toBeCloseTo(0.182916, 5)
    expect(rnd(3, 5)).toBeCloseTo(0.810257, 5)
  })
})
