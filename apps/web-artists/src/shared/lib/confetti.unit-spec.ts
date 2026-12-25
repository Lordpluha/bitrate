import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { burstConfetti } from './confetti'
import { resetConfettiStage, stageConfetti } from './confetti.fixture'
import { motionReduced } from './motion'

vi.mock('./motion', () => ({ motionReduced: vi.fn() }))

beforeEach(() => {
  vi.mocked(motionReduced).mockReturnValue(false)
})
afterEach(resetConfettiStage)

describe('burstConfetti setup', () => {
  it('adds nothing and schedules no frame under reduced motion', () => {
    vi.mocked(motionReduced).mockReturnValue(true)
    const stage = stageConfetti()
    burstConfetti()
    expect(stage.canvas()).toBeNull()
    expect(stage.queue).toHaveLength(0)
  })

  it('adds nothing when the canvas has no 2D context', () => {
    const stage = stageConfetti({ context: null })
    expect(() => burstConfetti()).not.toThrow()
    expect(stage.canvas()).toBeNull()
    expect(stage.queue).toHaveLength(0)
  })

  it('sizes a hidden canvas to the viewport in device pixels', () => {
    const stage = stageConfetti()
    burstConfetti()
    const canvas = stage.canvas()
    expect(canvas?.parentElement).toBe(document.body)
    expect(canvas?.width).toBe(2000)
    expect(canvas?.height).toBe(1000)
    expect(canvas?.getAttribute('aria-hidden')).toBe('true')
    expect(stage.context?.scaled).toEqual([[2, 2]])
    expect(stage.queue).toHaveLength(1)
  })

  it('treats a missing device pixel ratio as 1', () => {
    const stage = stageConfetti({
      viewport: { width: 300, height: 200, ratio: 0 },
    })
    burstConfetti()
    expect(stage.canvas()?.width).toBe(300)
    expect(stage.canvas()?.height).toBe(200)
    expect(stage.context?.scaled).toEqual([[1, 1]])
  })
})

describe('burstConfetti colours', () => {
  it('picks among the non-empty theme colours, trimmed', () => {
    const stage = stageConfetti({
      random: 0.6,
      colors: {
        '--color-artist-selection-border': '',
        '--color-artist-icon': ' red ',
        '--color-gradient-brand-to': 'blue',
      },
    })
    burstConfetti()
    stage.step()
    // 0.6 of two colours lands on the second one.
    expect(stage.context?.drawn[0]?.fillStyle).toBe('blue')
  })

  it('uses the first non-empty colour when randomness is at its lowest', () => {
    const stage = stageConfetti({
      random: 0,
      colors: {
        '--color-artist-selection-border': '',
        '--color-artist-icon': ' red ',
      },
    })
    burstConfetti()
    stage.step()
    expect(stage.context?.drawn[0]?.fillStyle).toBe('red')
  })

  it('falls back to currentColor when the theme defines none', () => {
    const stage = stageConfetti()
    burstConfetti()
    stage.step()
    expect(stage.context?.drawn[0]?.fillStyle).toBe('currentColor')
  })
})

describe('burstConfetti first frame', () => {
  it('clears the viewport and draws 140 pieces, each in its own saved state', () => {
    const stage = stageConfetti()
    burstConfetti()
    stage.step()
    expect(stage.context?.cleared).toEqual([[0, 0, 1000, 500]])
    expect(stage.context?.drawn).toHaveLength(140)
    expect(stage.context?.saves).toBe(140)
    expect(stage.context?.restores).toBe(140)
  })

  it('launches pieces from the top centre and moves them one step', () => {
    // random 0.75: x 550, y 90, vx 3.5, vy -9.75, turn 1.5π, spin 0.075, size 8.75.
    const stage = stageConfetti()
    burstConfetti()
    stage.step()
    const piece = stage.context?.drawn[0]
    expect(piece?.translate[0]).toBeCloseTo(550 + 3.5 * 0.99, 6)
    expect(piece?.translate[1]).toBeCloseTo(90 - 9.75 + 0.16, 6)
    expect(piece?.rotate).toBeCloseTo(1.5 * Math.PI + 0.075, 6)
    expect(piece?.alpha).toBeCloseTo(0.994, 6)
    expect(piece?.rect).toEqual([-4.375, -2.1875, 8.75, 4.375])
  })

  it('keeps accelerating pieces downwards and slowing them sideways', () => {
    const stage = stageConfetti()
    burstConfetti()
    stage.step()
    stage.step()
    const piece = stage.context?.drawn[140]
    const vx = 3.5 * 0.99 * 0.99
    expect(piece?.translate[0]).toBeCloseTo(550 + 3.5 * 0.99 + vx, 6)
    expect(piece?.translate[1]).toBeCloseTo(90 - 9.59 - 9.43, 6)
    expect(piece?.rotate).toBeCloseTo(1.5 * Math.PI + 0.15, 6)
    expect(piece?.alpha).toBeCloseTo(0.988, 6)
  })
})
