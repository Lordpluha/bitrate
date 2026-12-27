import { afterEach, describe, expect, it, vi } from 'vitest'
import { ballAt, mountTeamHarness, pointer } from './team.fixture'
import { finishTimelines } from './team.gsap.fixture'

vi.mock('gsap', async () => {
  const { fakeGsap } = await import('./team.gsap.fixture')
  return { gsap: fakeGsap }
})

let h: ReturnType<typeof mountTeamHarness>
afterEach(() => h.teardown())

const ball = (i: number) => {
  const el = h.balls[i]
  if (!el) throw new Error(`no bubble ${i}`)
  return el
}
const at = (i: number) => {
  const b = ballAt(ball(i))
  if (!b) throw new Error(`bubble ${i} is not drawn`)
  return b
}
const move = (x: number, y: number) =>
  pointer({ target: window, type: 'pointermove', x, y })

describe('mountTeam: carrying a bubble in the jar', () => {
  it('holds the bubble on press', () => {
    h = mountTeamHarness()
    h.api.team()
    const e = pointer({ target: ball(3), type: 'pointerdown', x: 210, y: 125 })
    expect(e.defaultPrevented).toBe(true)
    expect(h.ctx.state.dragging).toBe(true)
  })

  it('pulls the held bubble to the pointer, in pit pixels', () => {
    h = mountTeamHarness()
    h.api.team()
    h.tick(60)
    /* viewport (210, 125) is pit (220, 150) */
    pointer({ target: ball(3), type: 'pointerdown', x: 210, y: 125 })
    h.tick(90)
    expect(at(3).x).toBeCloseTo(220, 1)
    expect(at(3).y).toBeCloseTo(150, 1)
    move(260, 100)
    h.tick(90)
    expect(at(3).x).toBeCloseTo(320, 1)
    expect(at(3).y).toBeCloseTo(100, 1)
  })

  it('keeps the held bubble inside the closed jar', () => {
    h = mountTeamHarness()
    h.api.team()
    h.tick(60)
    pointer({ target: ball(3), type: 'pointerdown', x: 210, y: 125 })
    move(210, -400)
    h.tick(60)
    expect(at(3).y).toBeCloseTo(44 + 16.5, 1)
    expect(ball(3).parentElement).toBe(h.pit)
  })

  it('lets go on release: the pointer no longer pulls the bubble', () => {
    h = mountTeamHarness()
    h.api.team()
    h.tick(60)
    pointer({ target: ball(3), type: 'pointerdown', x: 210, y: 125 })
    h.tick(30)
    pointer({ target: window, type: 'pointerup' })
    expect(h.ctx.state.dragging).toBe(false)
    const released = at(3)
    /* pit (20, 20) is beyond the jar's top-left corner */
    move(110, 60)
    h.tick()
    expect(Math.abs(at(3).x - released.x)).toBeLessThan(5)
    expect(Math.abs(at(3).y - released.y)).toBeLessThan(10)
  })

  it('ignores pointer moves when nothing is held', () => {
    h = mountTeamHarness()
    h.api.team()
    h.tick(240)
    const before = at(3)
    move(110, 60)
    h.tick()
    expect(Math.abs(at(3).x - before.x)).toBeLessThan(5)
    expect(Math.abs(at(3).y - before.y)).toBeLessThan(5)
  })

  it('releases on pointer cancel too', () => {
    h = mountTeamHarness()
    h.api.team()
    pointer({ target: ball(3), type: 'pointerdown' })
    pointer({ target: window, type: 'pointercancel' })
    expect(h.ctx.state.dragging).toBe(false)
  })
})

describe('mountTeam: out of the open jar', () => {
  /** Settles the jar, takes the lid off and lifts the author out to viewport (210, -100). */
  const liftOut = () => {
    h.api.team()
    h.tick(120)
    pointer({ target: h.lid, type: 'click', detail: 0 })
    finishTimelines()
    pointer({ target: ball(0), type: 'pointerdown', x: 210, y: 125 })
    move(210, -100)
    h.tick(60)
  }

  it('moves a bubble carried over the rim to the loose layer', () => {
    h = mountTeamHarness()
    liftOut()
    expect(ball(0).parentElement).toBe(h.loose)
    expect(ball(0).classList.contains('loose-ball')).toBe(true)
    /* loose bubbles are sized in viewport pixels: 42 pit px of radius on a half-size pit */
    expect(ball(0).style.width).toBe('42px')
    expect(at(0).x).toBeCloseTo(210, 1)
    expect(at(0).y).toBeCloseTo(-100, 1)
  })

  it('follows the pointer across the landing', () => {
    h = mountTeamHarness()
    liftOut()
    move(900, 300)
    h.tick(60)
    expect(at(0).x).toBeCloseTo(900, 1)
    expect(at(0).y).toBeCloseTo(300, 1)
  })

  it('shows no card for a loose bubble', () => {
    h = mountTeamHarness()
    liftOut()
    pointer({ target: window, type: 'pointerup' })
    pointer({ target: ball(0), type: 'pointerenter' })
    expect(h.hc.classList.contains('open')).toBe(false)
  })

  it('drops a bubble that falls through the open rim back into the jar', () => {
    h = mountTeamHarness()
    liftOut()
    pointer({ target: window, type: 'pointerup' })
    h.tick(120)
    expect(ball(0).parentElement).toBe(h.pit)
    /* back under the card: the bubble comes before it in the pit */
    expect(
      ball(0).compareDocumentPosition(h.hc) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(ball(0).classList.contains('loose-ball')).toBe(false)
    expect(ball(0).style.width).toBe('84px')
    const b = at(0)
    expect(b.x).toBeGreaterThan(90)
    expect(b.x).toBeLessThan(350)
    expect(b.y).toBeLessThan(344)
  })
})
