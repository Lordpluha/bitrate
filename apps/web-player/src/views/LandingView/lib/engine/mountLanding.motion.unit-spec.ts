import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { engine, fakeStage, resetEngine } from './mountLanding.engine.fixture'
import { cleanupHarness, mountHarness } from './mountLanding.fixture'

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

/** MutationObserver callbacks run as microtasks. */
const flush = async () => {
  for (let i = 0; i < 10; i += 1) await Promise.resolve()
}

const switchTheme = async () => {
  document.documentElement.classList.toggle('dark')
  await flush()
}

describe('mountLanding motion', () => {
  it('draws the spectra once and starts no ticker under reduced motion', () => {
    mountHarness({ reduce: true })
    expect(engine.drawSpecs).toHaveBeenCalledWith(0)
    expect(engine.ticker.add).not.toHaveBeenCalled()
  })

  it('redraws the spectra on every frame until teardown', () => {
    const { teardown } = mountHarness()
    expect(engine.drawSpecs).not.toHaveBeenCalled()
    const tick = engine.ticker.add.mock.calls[0]?.[0]
    tick?.(1.5)
    expect(engine.drawSpecs).toHaveBeenCalledWith(1.5)
    teardown()
    expect(engine.ticker.remove).toHaveBeenCalledWith(tick)
  })

  it('starts the scenes with the intro', () => {
    const intro = Promise.resolve()
    engine.playIntro.mockReturnValue(intro)
    const { ctx } = mountHarness()
    expect(engine.playIntro).toHaveBeenCalledWith(ctx)
    expect(engine.start).toHaveBeenCalledWith(intro)
  })
})

describe('mountLanding theme changes', () => {
  it('repaints highlights when the app theme changes', async () => {
    const errors: unknown[] = []
    const onError = (e: ErrorEvent) => errors.push(e.error)
    window.addEventListener('error', onError)
    mountHarness()
    await switchTheme()
    window.removeEventListener('error', onError)
    expect(engine.clearTokenCache).toHaveBeenCalledTimes(1)
    expect(engine.paint).toHaveBeenCalledTimes(1)
    expect(errors).toEqual([])
  })

  it('rethemes the stage once it is there', async () => {
    const stage = fakeStage()
    engine.hasWebGL.mockReturnValue(true)
    engine.createStage.mockResolvedValue(stage)
    mountHarness({ canvas: true })
    await flush()
    await switchTheme()
    expect(stage.retheme).toHaveBeenCalledTimes(1)
  })

  it('ignores attributes other than class', async () => {
    mountHarness()
    document.documentElement.setAttribute('data-x', '1')
    await flush()
    expect(engine.paint).not.toHaveBeenCalled()
    document.documentElement.removeAttribute('data-x')
  })

  it('stops watching the theme after teardown', async () => {
    const { teardown } = mountHarness()
    teardown()
    await switchTheme()
    expect(engine.paint).not.toHaveBeenCalled()
  })
})
