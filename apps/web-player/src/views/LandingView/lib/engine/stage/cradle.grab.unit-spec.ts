import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  appearance,
  cleanupCradle,
  type Mounted,
  mountCradle,
  showCradle,
  tweens,
} from './cradle.fixture'
import {
  ballOnScreen,
  fire,
  heldX,
  rowOnScreen,
  SPAN,
} from './cradle.screen.fixture'

vi.mock('gsap', () => ({ gsap: { to: vi.fn(), killTweensOf: vi.fn() } }))

afterEach(cleanupCradle)

/** Presses at a client point; returns whether the press was claimed (default prevented). */
const press = (m: Mounted, x: number, y: number) =>
  !fire({ target: m.area, type: 'pointerdown', x, y })

/** Drags to a row position and steps the cradle without letting time pass. */
const dragTo = (m: Mounted, rowX: number) => {
  fire({ target: m.area, type: 'pointermove', x: rowOnScreen(m, rowX), y: 0 })
  m.api.frame(0)
}

const xOf = (m: Mounted, i: number) => m.balls[i]?.position.x ?? Number.NaN

describe('createCradle: picking a ball', () => {
  it.each([
    [0, SPAN],
    [1, SPAN],
    [2, -SPAN],
    [3, -SPAN],
    [4, -SPAN],
  ])('a press on ball %i grabs that ball', (i, target) => {
    const m = mountCradle()
    showCradle(m)
    const { x, y } = ballOnScreen(m, i)
    expect(press(m, x, y)).toBe(true)
    expect(m.state.dragging).toBe(true)
    expect(m.capture).toHaveBeenCalledWith(9)
    dragTo(m, target)
    expect(xOf(m, i)).toBeCloseTo(heldX(i, target), 6)
  })

  it('reaches a little past the ball for fingers', () => {
    const m = mountCradle()
    showCradle(m)
    const { x, y, r } = ballOnScreen(m, 2)
    expect(press(m, x, y + 1.3 * r)).toBe(true)
    expect(m.state.dragging).toBe(true)
  })

  it('ignores a press further away', () => {
    const m = mountCradle()
    showCradle(m)
    const { x, y, r } = ballOnScreen(m, 2)
    expect(press(m, x, y + 1.5 * r)).toBe(false)
    expect(m.state.dragging).toBe(false)
    expect(m.capture).not.toHaveBeenCalled()
  })

  it('picks the nearest ball when two are within reach', () => {
    const m = mountCradle()
    showCradle(m)
    const two = ballOnScreen(m, 2)
    const three = ballOnScreen(m, 3)
    const x = two.x + 0.8 * two.r
    expect(Math.hypot(three.x - x, three.y - two.y)).toBeLessThan(1.4 * two.r)
    press(m, x, two.y)
    dragTo(m, -SPAN)
    expect(xOf(m, 2)).toBeCloseTo(heldX(2, -SPAN), 6)
  })

  it('listens on the whole scene, not only the slot', () => {
    const m = mountCradle()
    showCradle(m)
    const { x, y } = ballOnScreen(m, 1)
    expect(m.area).toBe(m.holder)
    expect(press(m, x, y)).toBe(true)
  })

  it('listens on the slot when it is not inside a scene', () => {
    const m = mountCradle({ inScene: false })
    showCradle(m)
    const { x, y } = ballOnScreen(m, 1)
    expect(m.area).toBe(m.slot)
    expect(press(m, x, y)).toBe(true)
  })
})

describe('createCradle: when a press counts', () => {
  it('ignores presses while the cradle is still springing in', () => {
    const m = mountCradle()
    showCradle(m, 0.4)
    const { x, y } = ballOnScreen(m, 2)
    expect(press(m, x, y)).toBe(false)
    expect(m.state.dragging).toBe(false)
  })

  it('accepts presses from half way in', () => {
    const m = mountCradle()
    showCradle(m, 0.5)
    const { x, y } = ballOnScreen(m, 2)
    expect(press(m, x, y)).toBe(true)
  })

  it('ignores presses once the cradle is hidden', () => {
    const m = mountCradle()
    showCradle(m)
    const { x, y } = ballOnScreen(m, 2)
    m.api.show(false)
    tweens.to().mock.lastCall?.[1].onComplete?.()
    expect(m.group.visible).toBe(false)
    appearance(m).appear = 1
    expect(press(m, x, y)).toBe(false)
    expect(m.state.dragging).toBe(false)
  })
})

describe('createCradle: dragging along the row', () => {
  it.each([
    [3, SPAN],
    [1, -SPAN],
    [4, SPAN],
    [0, -SPAN],
  ])('holds ball %i under the pointer at row x %d', (i, target) => {
    const m = mountCradle()
    showCradle(m)
    const { x, y } = ballOnScreen(m, i)
    press(m, x, y)
    dragTo(m, target)
    expect(xOf(m, i)).toBeCloseTo(target, 6)
  })
})
