import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { engine, resetEngine } from './mountLanding.engine.fixture'
import { cleanupHarness, mountHarness, resize } from './mountLanding.fixture'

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

const LOCK = 'landing-lock'
const html = () => document.documentElement

beforeEach(resetEngine)
afterEach(cleanupHarness)

describe('mountLanding layout', () => {
  it('locks the page and fits the board in the scenes mode', () => {
    const { root, ctx, teardown } = mountHarness({ width: 1296, height: 810 })
    expect(ctx.tall).toBe(false)
    expect(ctx.reduce).toBe(false)
    expect(html().classList.contains(LOCK)).toBe(true)
    expect(root.classList.contains('is-tall')).toBe(false)
    expect(root.style.getPropertyValue('--s')).toBe('0.9')
    teardown()
    expect(html().classList.contains(LOCK)).toBe(false)
  })

  it('stacks scenes and leaves page scroll alone in the tall mode', () => {
    const { root, ctx } = mountHarness({ width: 1440, height: 600 })
    expect(ctx.tall).toBe(true)
    expect(html().classList.contains(LOCK)).toBe(false)
    expect(root.classList.contains('is-tall')).toBe(true)
    expect(root.style.getPropertyValue('--s')).toBe('1')
  })

  it('keeps a reduced-motion tall window static and unlocked', () => {
    const { root, ctx } = mountHarness({
      width: 1440,
      height: 600,
      reduce: true,
    })
    expect(ctx.reduce).toBe(true)
    expect(ctx.tall).toBe(false)
    expect(html().classList.contains(LOCK)).toBe(false)
    expect(root.classList.contains('is-tall')).toBe(false)
  })

  it('does not lock the page under reduced motion', () => {
    mountHarness({ reduce: true })
    expect(html().classList.contains(LOCK)).toBe(false)
  })

  it('hands the engine a fresh context', () => {
    const { root, copy, ctx } = mountHarness()
    expect(ctx.root).toBe(root)
    expect(ctx.copy).toBe(copy)
    expect(ctx.scenes).toEqual([...root.querySelectorAll('.scene')])
    expect(ctx.scenes).toHaveLength(2)
    expect(ctx.state).toEqual({
      index: 0,
      animating: false,
      dragging: false,
      intro: false,
    })
    expect(ctx.signal.aborted).toBe(false)
    expect(engine.mountCursor).toHaveBeenCalledWith(ctx)
  })

  it('refits on resize and asks to remount when the mode changes', () => {
    const { root, onModeChange } = mountHarness({ width: 1296, height: 810 })
    resize({ width: 1440, height: 900 })
    expect(root.style.getPropertyValue('--s')).toBe('1')
    expect(onModeChange).not.toHaveBeenCalled()
    resize({ width: 800, height: 900 })
    expect(onModeChange).toHaveBeenCalledTimes(1)
    expect(root.style.getPropertyValue('--s')).toBe('1')
  })

  it('stops listening to resize and pointer moves after teardown', () => {
    const { root, onModeChange, ctx, teardown } = mountHarness()
    teardown()
    expect(ctx.signal.aborted).toBe(true)
    resize({ width: 800, height: 900 })
    expect(onModeChange).not.toHaveBeenCalled()
    expect(root.style.getPropertyValue('--s')).toBe('0.9')
    window.dispatchEvent(
      new PointerEvent('pointermove', { clientX: 800, clientY: 900 }),
    )
    expect(ctx.pointer.nx).toBe(0)
  })

  it('runs registered teardown steps in reverse order', () => {
    const { ctx, teardown } = mountHarness()
    const order: string[] = []
    ctx.onDispose(() => order.push('first'))
    ctx.onDispose(() => order.push('second'))
    teardown()
    expect(order).toEqual(['second', 'first'])
  })

  it('kills the tweens of everything inside the root on teardown', () => {
    const { root, teardown } = mountHarness()
    teardown()
    const targets = engine.killTweensOf.mock.calls[0]?.[0]
    expect([...(targets ?? [])]).toEqual([...root.querySelectorAll('*')])
    expect(targets).toHaveLength(3)
  })
})
