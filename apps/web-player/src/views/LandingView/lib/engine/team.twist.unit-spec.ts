import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountTeamHarness, pointer } from './team.fixture'
import { callsOn, finishTimelines } from './team.gsap.fixture'

vi.mock('gsap', async () => {
  const { fakeGsap } = await import('./team.gsap.fixture')
  return { gsap: fakeGsap }
})

let h: ReturnType<typeof mountTeamHarness>
afterEach(() => h.teardown())

const lastLidSet = () => callsOn({ method: 'set', target: h.lid }).at(-1)?.vars
const on = (type: string, x = 0) => pointer({ target: h.lid, type, x })
const wiggles = () => callsOn({ method: 'fromTo', target: h.lid })
/** Grabs the lid at x = 200 and lets go after moving `dx` viewport pixels. */
const twist = (dx: number) => {
  on('pointerdown', 200)
  on('pointermove', 200 + dx)
  on('pointerup', 200 + dx)
}

describe('mountTeam: twisting the lid', () => {
  it('grabs the lid on press', () => {
    h = mountTeamHarness()
    h.api.team()
    const e = on('pointerdown', 200)
    expect(e.defaultPrevented).toBe(true)
    expect(h.lid.setPointerCapture).toHaveBeenCalled()
    expect(h.ctx.state.dragging).toBe(true)
    expect(h.lid.classList.contains('twisting')).toBe(true)
  })

  it('turns the lid by the sideways drag in pit pixels', () => {
    h = mountTeamHarness()
    h.api.team()
    on('pointerdown', 200)
    /* 97.5 viewport px = 195 pit px = half of a 390 px turn; the seal eats part of it */
    on('pointermove', 297.5)
    const turns = 0.08 + 0.5 - 0.08 / 0.35
    expect(lastLidSet()?.y).toBeCloseTo(-turns * 7 * 0.5)
    expect(h.lid.getAttribute('aria-pressed')).toBeNull()
  })

  it('pops the lid off when twisted to the end of the thread', () => {
    h = mountTeamHarness()
    h.api.team()
    on('pointerdown', 200)
    on('pointermove', 900)
    expect(h.lid.getAttribute('aria-pressed')).toBe('true')
    expect(h.vibrate).toHaveBeenCalledTimes(1)
  })

  it('ignores moves and releases without a press', () => {
    h = mountTeamHarness()
    h.api.team()
    const before = callsOn({ method: 'set', target: h.lid }).length
    on('pointermove', 400)
    expect(callsOn({ method: 'set', target: h.lid })).toHaveLength(before)
    /* a drag held elsewhere (the jar) survives; no bubbling, so the window drop stays out */
    h.ctx.state.dragging = true
    h.lid.dispatchEvent(new PointerEvent('pointerup'))
    expect(h.ctx.state.dragging).toBe(true)
  })

  it('cannot be grabbed while the lid is off', () => {
    h = mountTeamHarness()
    h.api.team()
    pointer({ target: h.lid, type: 'click', detail: 0 })
    finishTimelines()
    expect(on('pointerdown', 200).defaultPrevented).toBe(false)
    expect(h.lid.classList.contains('twisting')).toBe(false)
    expect(h.ctx.state.dragging).toBe(false)
  })

  it('cannot be grabbed while it is still landing', () => {
    h = mountTeamHarness()
    h.api.team()
    pointer({ target: h.lid, type: 'click', detail: 0 })
    expect(on('pointerdown', 200).defaultPrevented).toBe(false)
  })
})

describe('mountTeam: letting go of the lid', () => {
  it('releases the drag', () => {
    h = mountTeamHarness()
    h.api.team()
    twist(40)
    expect(h.ctx.state.dragging).toBe(false)
    expect(h.lid.classList.contains('twisting')).toBe(false)
  })

  it('wiggles the lid and shows the hint after a tap', () => {
    h = mountTeamHarness()
    h.api.team()
    if (h.hint) h.hint.hidden = true
    /* 1.5 viewport px is 3 pit px: still a tap */
    twist(1.5)
    expect(h.hint?.hidden).toBe(false)
    const [wiggle] = wiggles()
    expect(wiggle?.vars).toEqual({ rotate: -1.5 })
    expect(wiggle?.to).toMatchObject({ rotate: 0, duration: 0.45 })
  })

  it('treats a drag of four pit pixels as a twist', () => {
    h = mountTeamHarness()
    h.api.team()
    if (h.hint) h.hint.hidden = true
    twist(-2)
    expect(wiggles()).toHaveLength(0)
    expect(h.hint?.hidden).toBe(true)
  })

  it('remembers the farthest the pointer went', () => {
    h = mountTeamHarness()
    h.api.team()
    on('pointerdown', 200)
    on('pointermove', 230)
    on('pointermove', 200)
    on('pointercancel', 200)
    expect(wiggles()).toHaveLength(0)
    expect(h.ctx.state.dragging).toBe(false)
  })

  it('does not wiggle with reduced motion', () => {
    h = mountTeamHarness({ reduce: true })
    twist(0)
    expect(wiggles()).toHaveLength(0)
    expect(h.ctx.state.dragging).toBe(false)
  })

  it('wiggles without a hint element too', () => {
    h = mountTeamHarness({ hint: false })
    h.api.team()
    twist(0)
    expect(wiggles()).toHaveLength(1)
  })
})
