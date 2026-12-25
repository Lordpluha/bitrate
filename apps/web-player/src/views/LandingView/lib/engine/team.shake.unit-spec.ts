import { afterEach, describe, expect, it, vi } from 'vitest'
import { ballAt, mountTeamHarness, pointer } from './team.fixture'
import { callsOn, teamGsap } from './team.gsap.fixture'

vi.mock('gsap', async () => {
  const { fakeGsap } = await import('./team.gsap.fixture')
  return { gsap: fakeGsap }
})

let h: ReturnType<typeof mountTeamHarness>
afterEach(() => h.teardown())

const on = (type: string, x = 300, y = 300) =>
  pointer({ target: h.jar, type, x, y })
/** The jar's offset as drawn on the last frame. */
const drawnShift = () => {
  h.tick()
  return h.jar.style.transform
}
const settleTweens = () =>
  teamGsap.calls.filter((c) => c.method === 'to' && 'x' in c.vars)

describe('mountTeam: shaking the jar', () => {
  it('takes hold of the glass on press', () => {
    h = mountTeamHarness()
    h.api.team()
    const e = on('pointerdown')
    expect(e.defaultPrevented).toBe(true)
    expect(h.jar.setPointerCapture).toHaveBeenCalled()
    expect(h.ctx.state.dragging).toBe(true)
    expect(
      teamGsap.calls.filter((c) => c.method === 'killTweensOf'),
    ).toHaveLength(1)
  })

  it('moves the jar with the hand, in pit pixels', () => {
    h = mountTeamHarness()
    h.api.team()
    on('pointerdown')
    on('pointermove', 310, 305)
    expect(drawnShift()).toBe('translate(20px, 10px)')
    const lid = callsOn({ method: 'set', target: h.lid }).at(-1)?.vars
    expect(lid?.x).toBe(20)
    expect(lid?.y).toBe(10)
  })

  it('cannot shove the jar further than its reach', () => {
    h = mountTeamHarness()
    h.api.team()
    on('pointerdown')
    on('pointermove', 400, 400)
    expect(drawnShift()).toBe('translate(35px, 23px)')
    on('pointermove', 200, 200)
    expect(drawnShift()).toBe('translate(-35px, -23px)')
  })

  it('keeps the bubbles inside the shoved jar', () => {
    h = mountTeamHarness()
    h.api.team()
    h.tick(60)
    on('pointerdown')
    on('pointermove', 400, 400)
    h.tick(30)
    for (const el of h.balls) {
      const b = ballAt(el)
      if (!b) continue
      expect(b.x - b.r).toBeGreaterThanOrEqual(90 + 35 - 0.5)
      expect(b.x + b.r).toBeLessThanOrEqual(350 + 35 + 0.5)
      expect(b.y + b.r).toBeLessThanOrEqual(344 + 23 + 0.5)
      expect(b.y - b.r).toBeGreaterThanOrEqual(44 + 23 - 0.5)
    }
  })

  it('lets the jar settle back when released', () => {
    h = mountTeamHarness()
    h.api.team()
    on('pointerdown')
    on('pointermove', 400, 400)
    on('pointerup')
    expect(h.ctx.state.dragging).toBe(false)
    expect(settleTweens()[0]?.vars).toMatchObject({ x: 0, y: 0, duration: 0.6 })
    expect(drawnShift()).toBe('translate(0px, 0px)')
    on('pointermove', 500, 500)
    expect(drawnShift()).toBe('translate(0px, 0px)')
  })

  it('settles at once with reduced motion', () => {
    h = mountTeamHarness({ reduce: true })
    on('pointerdown')
    on('pointercancel')
    expect(settleTweens()[0]?.vars.duration).toBe(0)
  })

  it('ignores a release without a hold', () => {
    h = mountTeamHarness()
    h.api.team()
    /* no bubbling, so the window drop (a held bubble's release) stays out */
    h.ctx.state.dragging = true
    h.jar.dispatchEvent(new PointerEvent('pointerup'))
    expect(h.ctx.state.dragging).toBe(true)
    expect(settleTweens()).toHaveLength(0)
  })

  it('cannot be held while the lid is moving on its own', () => {
    h = mountTeamHarness()
    h.api.team()
    pointer({ target: h.lid, type: 'click', detail: 0 })
    expect(on('pointerdown').defaultPrevented).toBe(false)
    on('pointermove', 400, 400)
    expect(drawnShift()).toBe('translate(0px, 0px)')
  })
})
