import { afterEach, describe, expect, it, vi } from 'vitest'
import { ballAt, mountTeamHarness, pointer } from './team.fixture'
import { finishTimelines, teamGsap } from './team.gsap.fixture'

vi.mock('gsap', async () => {
  const { fakeGsap } = await import('./team.gsap.fixture')
  return { gsap: fakeGsap }
})

let h: ReturnType<typeof mountTeamHarness>
afterEach(() => h.teardown())

const author = () => {
  const el = h.balls[0]
  if (!el) throw new Error('no author bubble')
  return el
}
const at = () => {
  const b = ballAt(author())
  if (!b) throw new Error('the author bubble is not drawn')
  return b
}
const move = (x: number, y: number) =>
  pointer({ target: window, type: 'pointermove', x, y })
const release = () => pointer({ target: window, type: 'pointerup' })

/** Takes the lid off and carries the author out of the jar to viewport (`x`, `y`), still held. */
const carryOut = ({ x, y }: { x: number; y: number }) => {
  h.api.team()
  h.tick(120)
  pointer({ target: h.lid, type: 'click', detail: 0 })
  finishTimelines()
  pointer({ target: author(), type: 'pointerdown', x: 210, y: 125 })
  move(210, -100)
  h.tick(30)
  move(x, y)
  h.tick(60)
}

/** Throws the author out beside the jar and lets it fall off the bottom of the screen. */
const throwAway = () => {
  carryOut({ x: 900, y: -100 })
  release()
  h.tick(150)
}

describe('mountTeam: falling off the landing', () => {
  it('hides a bubble that falls below the screen', () => {
    h = mountTeamHarness()
    throwAway()
    expect(author().style.visibility).toBe('hidden')
    expect(author().parentElement).toBe(h.loose)
  })

  it('keeps a held bubble below the screen in view', () => {
    h = mountTeamHarness()
    carryOut({ x: 900, y: 1200 })
    expect(author().style.visibility).toBe('')
    expect(at().y).toBeCloseTo(1200, 1)
    release()
    h.tick()
    expect(author().style.visibility).toBe('hidden')
  })

  it('does not catch a bubble in the rim outside the team scene', () => {
    h = mountTeamHarness()
    carryOut({ x: 210, y: -100 })
    release()
    h.setScene('hero')
    h.tick(150)
    expect(author().parentElement).toBe(h.loose)
    expect(author().style.visibility).toBe('hidden')
  })
})

describe('mountTeam: caught by the footer', () => {
  it('drops what fell in from above the screen', () => {
    h = mountTeamHarness()
    throwAway()
    h.api.cta()
    h.setScene('cta')
    h.tick()
    expect(author().style.visibility).toBe('')
    /* gravity on a loose bubble scales with its size: half here, 1300 px/s² */
    expect(at().y).toBeCloseTo(-21 + 975 / 3600, 3)
    expect(at().x).toBeGreaterThanOrEqual(21)
    expect(at().x).toBeLessThanOrEqual(window.innerWidth - 21)
  })

  it('caps a slow frame at 33 ms', () => {
    h = mountTeamHarness()
    throwAway()
    h.api.cta()
    h.setScene('cta')
    teamGsap.ratio = 10
    h.tick()
    expect(at().y).toBeCloseTo(-21 + 975 * 0.033 * 0.033, 3)
  })

  it('lands the bubble on the footer', () => {
    h = mountTeamHarness()
    throwAway()
    h.api.cta()
    h.setScene('cta')
    h.tick(400)
    expect(at().y + at().r).toBeCloseTo(600, 0)
  })

  it('uses the bottom of the window when the footer is off screen', () => {
    h = mountTeamHarness()
    throwAway()
    h.layout.footerTop = 0
    h.api.cta()
    h.setScene('cta')
    h.tick(400)
    expect(at().y + at().r).toBeCloseTo(window.innerHeight, 0)
  })
})
