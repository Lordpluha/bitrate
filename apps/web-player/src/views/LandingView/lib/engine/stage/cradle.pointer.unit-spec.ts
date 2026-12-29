import { afterEach, describe, expect, it, vi } from 'vitest'
import {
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

const at = (
  m: Mounted,
  type: string,
  x: number,
  y: number,
  pointerType?: string,
) => fire({ target: m.area, type, x, y, pointerType })

/** Grabs ball 3 and holds it at the right end of the row. */
const holdBallThree = (m: Mounted) => {
  const { x, y } = ballOnScreen(m, 3)
  at(m, 'pointerdown', x, y)
  at(m, 'pointermove', rowOnScreen(m, SPAN), 0)
  m.api.frame(0)
}

const ballThree = (m: Mounted) => m.balls[3]?.position.x ?? Number.NaN

describe('createCradle: hover cursor', () => {
  it('shows a grab cursor over any ball, the first one included', () => {
    const m = mountCradle()
    showCradle(m)
    m.area.style.cursor = 'wait'
    const { x, y } = ballOnScreen(m, 0)
    at(m, 'pointermove', x, y)
    expect(m.area.style.cursor).toBe('grab')
  })

  it('clears the cursor away from the balls', () => {
    const m = mountCradle()
    showCradle(m)
    m.area.style.cursor = 'wait'
    at(m, 'pointermove', 1, 1)
    expect(m.area.style.cursor).toBe('')
  })

  it('leaves the cursor alone for touch', () => {
    const m = mountCradle()
    showCradle(m)
    m.area.style.cursor = 'wait'
    const { x, y } = ballOnScreen(m, 2)
    at(m, 'pointermove', x, y, 'touch')
    expect(m.area.style.cursor).toBe('wait')
  })

  it('leaves the cursor alone while the cradle is hidden', () => {
    const m = mountCradle()
    showCradle(m)
    const { x, y } = ballOnScreen(m, 2)
    m.api.show(false)
    tweens.to().mock.lastCall?.[1].onComplete?.()
    m.area.style.cursor = 'wait'
    at(m, 'pointermove', x, y)
    expect(m.area.style.cursor).toBe('wait')
  })

  it('does not change the cursor while a ball is held', () => {
    const m = mountCradle()
    showCradle(m)
    holdBallThree(m)
    m.area.style.cursor = 'wait'
    at(m, 'pointermove', 1, 1)
    expect(m.area.style.cursor).toBe('wait')
  })
})

describe('createCradle: letting go', () => {
  it.each(['pointerup', 'pointercancel'])('%s releases the ball', (type) => {
    const m = mountCradle()
    showCradle(m)
    holdBallThree(m)
    expect(ballThree(m)).toBeCloseTo(heldX(3, SPAN), 6)
    at(m, type, 0, 0)
    expect(m.state.dragging).toBe(false)
    at(m, 'pointermove', rowOnScreen(m, -SPAN), 0)
    m.api.frame(0.02)
    expect(ballThree(m)).toBeGreaterThan(heldX(3, 0))
    expect(ballThree(m)).not.toBeCloseTo(heldX(3, SPAN), 6)
  })

  it('leaves a drag that started elsewhere alone', () => {
    const m = mountCradle()
    showCradle(m)
    m.state.dragging = true
    at(m, 'pointerup', 0, 0)
    expect(m.state.dragging).toBe(true)
  })
})

describe('createCradle: unmount', () => {
  it('stops listening for presses', () => {
    const m = mountCradle()
    showCradle(m)
    m.controller.abort()
    const { x, y } = ballOnScreen(m, 2)
    expect(at(m, 'pointerdown', x, y)).toBe(true)
    expect(m.state.dragging).toBe(false)
  })

  it('stops following and releasing a held ball', () => {
    const m = mountCradle()
    showCradle(m)
    holdBallThree(m)
    m.controller.abort()
    at(m, 'pointermove', rowOnScreen(m, -SPAN), 0)
    at(m, 'pointerup', 0, 0)
    at(m, 'pointercancel', 0, 0)
    m.api.frame(0)
    expect(m.state.dragging).toBe(true)
    expect(ballThree(m)).toBeCloseTo(heldX(3, SPAN), 6)
  })

  it('stops updating the hover cursor', () => {
    const m = mountCradle()
    showCradle(m)
    m.controller.abort()
    m.area.style.cursor = 'wait'
    const { x, y } = ballOnScreen(m, 2)
    at(m, 'pointermove', x, y)
    expect(m.area.style.cursor).toBe('wait')
  })
})
