import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { engine, fakeStage, resetEngine } from './mountLanding.engine.fixture'
import { cleanupHarness, mountHarness } from './mountLanding.fixture'
import type { Stage } from './stage'

vi.mock('gsap', async () => {
  const { engine } = await import('./mountLanding.engine.fixture')
  return {
    gsap: {
      ticker: engine.ticker,
      delayedCall: engine.delayedCall,
      killTweensOf: engine.killTweensOf,
    },
  }
})
vi.mock('./canvases', async () => {
  const { engine } = await import('./mountLanding.engine.fixture')
  return { createCanvases: () => ({ drawSpecs: engine.drawSpecs }) }
})
vi.mock('./headings', async () => {
  const { engine } = await import('./mountLanding.engine.fixture')
  return {
    mountHeadings: () => ({ glitch: engine.glitch, paint: engine.paint }),
  }
})
vi.mock('./team', async () => {
  const { engine } = await import('./mountLanding.engine.fixture')
  return { mountTeam: () => ({ team: engine.team, cta: engine.cta }) }
})
vi.mock('./palette', async () => {
  const { engine } = await import('./mountLanding.engine.fixture')
  return { clearTokenCache: engine.clearTokenCache }
})
vi.mock('./pointer', async () => {
  const { engine } = await import('./mountLanding.engine.fixture')
  return { mountPointer: engine.mountPointer }
})
vi.mock('./cursor', async () => {
  const { engine } = await import('./mountLanding.engine.fixture')
  return { mountCursor: engine.mountCursor }
})
vi.mock('./fallback2d', async () => {
  const { engine } = await import('./mountLanding.engine.fixture')
  return {
    mountParticles2d: engine.mountParticles2d,
    mountPartners2d: engine.mountPartners2d,
  }
})
vi.mock('./intro', async () => {
  const { engine } = await import('./mountLanding.engine.fixture')
  return { playIntro: engine.playIntro }
})
vi.mock('./scenes', async () => {
  const { engine } = await import('./mountLanding.engine.fixture')
  return {
    mountScenes: (...args: Parameters<typeof engine.mountScenes>) => {
      engine.mountScenes(...args)
      return { start: engine.start }
    },
  }
})
vi.mock('./stage', async () => {
  const { engine } = await import('./mountLanding.engine.fixture')
  return { hasWebGL: engine.hasWebGL, createStage: engine.createStage }
})

beforeEach(resetEngine)
afterEach(cleanupHarness)

/** Lets `createStage` settle and the follow-up promise callbacks run. */
const flush = async () => {
  for (let i = 0; i < 10; i += 1) await Promise.resolve()
}

const resolvedStage = () => {
  const stage = fakeStage()
  engine.hasWebGL.mockReturnValue(true)
  engine.createStage.mockResolvedValue(stage)
  return stage
}

describe('mountLanding without WebGL', () => {
  it('uses the 2D partners but no particles when there is no canvas', () => {
    engine.hasWebGL.mockReturnValue(true)
    const { ctx, deps } = mountHarness()
    expect(engine.mountPartners2d).toHaveBeenCalledWith(ctx)
    expect(engine.mountParticles2d).not.toHaveBeenCalled()
    expect(engine.createStage).not.toHaveBeenCalled()
    expect(deps.onEnter).toEqual({
      team: engine.team,
      cta: engine.cta,
      partners: engine.resetPartners,
    })
    expect(deps.glitch).toBe(engine.glitch)
    expect(deps.stage).toBeNull()
  })

  it('draws the 2D particle field on the canvas', () => {
    const { root, ctx, deps } = mountHarness({ canvas: true })
    expect(engine.mountParticles2d).toHaveBeenCalledWith({
      ctx,
      canvas: root.querySelector('#stage'),
    })
    expect(engine.createStage).not.toHaveBeenCalled()
    expect(deps.onEnter.partners).toBe(engine.resetPartners)
  })
})

describe('mountLanding with WebGL', () => {
  it('builds the stage instead of the 2D fallbacks', async () => {
    const stage = resolvedStage()
    const { root, ctx, deps, teardown } = mountHarness({ canvas: true })
    expect(engine.mountPartners2d).not.toHaveBeenCalled()
    expect(engine.mountParticles2d).not.toHaveBeenCalled()
    expect(deps.onEnter).not.toHaveProperty('partners')
    expect(engine.createStage).toHaveBeenCalledWith({
      ctx,
      canvas: root.querySelector('#stage'),
    })
    expect(deps.stage).toBeNull()
    ctx.state.index = 2
    await flush()
    expect(deps.stage).toBe(stage)
    expect(stage.start).toHaveBeenCalled()
    expect(stage.go).toHaveBeenCalledWith(2, 1.8)
    expect(engine.delayedCall).not.toHaveBeenCalled()
    expect(stage.dispose).not.toHaveBeenCalled()
    teardown()
    expect(stage.dispose).toHaveBeenCalledTimes(1)
  })

  it('parks a reduced-motion stage on the first scene', async () => {
    const stage = resolvedStage()
    mountHarness({ canvas: true, reduce: true })
    await flush()
    expect(stage.go).toHaveBeenCalledWith(0, 0.01)
    expect(engine.delayedCall).toHaveBeenCalledWith(0.1, stage.still)
    expect(stage.start).not.toHaveBeenCalled()
  })

  it('disposes a stage that arrives after teardown', async () => {
    let arrive: (s: Stage) => void = () => {}
    engine.hasWebGL.mockReturnValue(true)
    engine.createStage.mockReturnValue(
      new Promise<Stage>((resolve) => {
        arrive = resolve
      }),
    )
    const { deps, teardown } = mountHarness({ canvas: true })
    teardown()
    const stage = fakeStage()
    arrive(stage)
    await flush()
    expect(stage.dispose).toHaveBeenCalledTimes(1)
    expect(stage.start).not.toHaveBeenCalled()
    expect(deps.stage).toBeNull()
  })

  it('falls back to the 2D field when the stage fails', async () => {
    engine.hasWebGL.mockReturnValue(true)
    engine.createStage.mockRejectedValue(new Error('context lost'))
    const { root, ctx } = mountHarness({ canvas: true })
    await flush()
    expect(engine.mountParticles2d).toHaveBeenCalledWith({
      ctx,
      canvas: root.querySelector('#stage'),
    })
  })

  it('skips the fallback when the stage fails after teardown', async () => {
    let fail: (e: Error) => void = () => {}
    engine.hasWebGL.mockReturnValue(true)
    engine.createStage.mockReturnValue(
      new Promise<Stage>((_resolve, reject) => {
        fail = reject
      }),
    )
    const { teardown } = mountHarness({ canvas: true })
    teardown()
    fail(new Error('context lost'))
    await flush()
    expect(engine.mountParticles2d).not.toHaveBeenCalled()
  })
})
