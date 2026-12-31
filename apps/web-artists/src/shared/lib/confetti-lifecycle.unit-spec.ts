import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { burstConfetti } from './confetti'
import { resetConfettiStage, stageConfetti } from './confetti.fixture'
import { motionReduced } from './motion'

vi.mock('./motion', () => ({ motionReduced: vi.fn() }))

beforeEach(() => {
  vi.mocked(motionReduced).mockReturnValue(false)
})
afterEach(resetConfettiStage)

describe('burstConfetti lifecycle', () => {
  it('keeps animating on the canvas while pieces are still falling', () => {
    const stage = stageConfetti()
    burstConfetti()
    stage.step()
    expect(stage.queue).toHaveLength(1)
    expect(stage.canvas()).not.toBeNull()
  })

  it('removes the canvas once every piece has fallen 20px below the viewport', () => {
    // random 0.75 gives every piece the same path; it passes y 520 on frame 156.
    const stage = stageConfetti()
    burstConfetti()
    const frames = stage.runAll()
    expect(frames).toBe(156)
    expect(stage.queue).toHaveLength(0)
    expect(stage.canvas()).toBeNull()
    // The last frame still drew the pieces that were then dropped.
    expect(stage.context?.drawn).toHaveLength(156 * 140)
  })

  it('removes the canvas once every piece has faded out, even on screen', () => {
    // A viewport too tall to fall out of: pieces end by life (0.006 per frame).
    const stage = stageConfetti({
      viewport: { width: 1000, height: 100_000, ratio: 1 },
    })
    burstConfetti()
    const frames = stage.runAll()
    expect(frames).toBe(167)
    expect(stage.canvas()).toBeNull()
    const last = stage.context?.drawn.at(-1)
    // Faded pieces are drawn fully transparent, never with a negative alpha.
    expect(last?.alpha).toBe(0)
  })
})
