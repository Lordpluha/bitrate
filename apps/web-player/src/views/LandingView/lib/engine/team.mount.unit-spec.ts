import { afterEach, describe, expect, it, vi } from 'vitest'
import { ballAt, mountTeamHarness } from './team.fixture'
import { callsOn, teamGsap } from './team.gsap.fixture'

vi.mock('gsap', async () => {
  const { fakeGsap } = await import('./team.gsap.fixture')
  return { gsap: fakeGsap }
})

let h: ReturnType<typeof mountTeamHarness>
afterEach(() => h.teardown())

/** A pit where the jar is drawn at 0.75: left 105, right 495, top 74, bottom 524. */
const THREE_QUARTER_PIT = { width: 600, height: 540 } as const

describe('mountTeam: markup', () => {
  it('adds a hidden layer for loose bubbles to the landing root', () => {
    h = mountTeamHarness()
    expect(h.loose.parentElement).toBe(h.root)
    expect(h.loose.getAttribute('aria-hidden')).toBe('true')
  })

  it('puts one labelled bubble per team member into the pit', () => {
    h = mountTeamHarness()
    expect(h.balls).toHaveLength(23)
    const [author] = h.balls
    expect(author?.textContent).toBe('VT')
    expect(author?.getAttribute('aria-label')).toBe('Vladyslav Tesliuk')
    expect(author?.title).toBe('Vladyslav Tesliuk')
    expect(author?.classList.contains('person')).toBe(true)
    expect(h.balls[3]?.classList.contains('tech')).toBe(true)
    expect(h.balls[3]?.textContent).toBe('Next.js')
  })

  it('removes the loose layer, the bubbles and the ticker on dispose', () => {
    h = mountTeamHarness()
    expect(teamGsap.ticks).toHaveLength(1)
    h.dispose()
    expect(h.root.contains(h.loose)).toBe(false)
    expect(h.pit.querySelectorAll('.ball')).toHaveLength(0)
    expect(teamGsap.ticks).toHaveLength(0)
  })
})

describe('mountTeam: layout', () => {
  it('places the jar, the lid and the hint for the pit size', () => {
    h = mountTeamHarness({ pit: THREE_QUARTER_PIT })
    h.api.team()
    expect(h.jar.style.left).toBe('105px')
    expect(h.jar.style.top).toBe('74px')
    expect(h.jar.style.width).toBe('390px')
    expect(h.jar.style.height).toBe('450px')
    expect(h.lid.style.left).toBe('96px')
    expect(h.lid.style.top).toBe('51.5px')
    expect(h.lid.style.width).toBe('408px')
    expect(h.lid.style.height).toBe('25.5px')
    expect(h.hint?.style.left).toBe('105px')
    expect(h.hint?.style.top).toBe('27.5px')
    expect(h.hint?.style.width).toBe('390px')
  })

  it('works without a hint', () => {
    h = mountTeamHarness({ hint: false })
    expect(() => h.api.team()).not.toThrow()
    expect(h.jar.style.width).toBe('260px')
  })

  it('scales the bubbles with the jar; only stack labels shrink to fit', () => {
    h = mountTeamHarness({ pit: THREE_QUARTER_PIT })
    h.api.team()
    const [author, , artist] = h.balls
    expect(author?.style.width).toBe('126px')
    expect(author?.style.height).toBe('126px')
    expect(author?.style.fontSize).toBe('')
    expect(artist?.style.width).toBe('108px')
    const expo = h.balls[12]
    expect(expo?.textContent).toBe('Expo')
    expect(expo?.style.width).toBe('55.5px')
    expect(expo?.style.fontSize).toBe('9px')
  })

  it('draws the closed lid screwed tight', () => {
    h = mountTeamHarness()
    h.api.team()
    expect(h.lid.style.getPropertyValue('--twist')).toBe('0px')
    expect(callsOn({ method: 'set', target: h.lid }).at(-1)?.vars).toEqual({
      x: 0,
      y: 0,
      rotate: 0,
      transformOrigin: '50% 50%',
    })
  })

  it('lays the jar out again when the window is resized', () => {
    h = mountTeamHarness()
    h.api.team()
    Object.defineProperty(h.pit, 'offsetWidth', { value: 600 })
    Object.defineProperty(h.pit, 'offsetHeight', { value: 540 })
    window.dispatchEvent(new Event('resize'))
    expect(h.jar.style.left).toBe('105px')
    expect(h.balls[0]?.style.width).toBe('126px')
  })
})

describe('mountTeam: frames', () => {
  it('draws nothing until the team scene starts the drop', () => {
    h = mountTeamHarness()
    h.tick(3)
    expect(h.balls.every((b) => b.style.transform === '')).toBe(true)
  })

  it('stays idle in other scenes while every bubble is in the jar', () => {
    h = mountTeamHarness({ scene: 'hero' })
    h.api.team()
    h.tick(3)
    expect(h.balls.every((b) => b.style.transform === '')).toBe(true)
    expect(h.jar.style.transform).toBe('')
  })

  it('keeps every bubble inside the closed jar', () => {
    h = mountTeamHarness()
    h.api.team()
    h.tick(120)
    for (const el of h.balls) {
      const b = ballAt(el)
      expect(b).not.toBeNull()
      if (!b) continue
      expect(b.x - b.r).toBeGreaterThanOrEqual(90 - 0.5)
      expect(b.x + b.r).toBeLessThanOrEqual(350 + 0.5)
      expect(b.y - b.r).toBeGreaterThanOrEqual(44 - 0.5)
      expect(b.y + b.r).toBeLessThanOrEqual(344 + 0.5)
    }
    expect(h.jar.style.transform).toBe('translate(0px, 0px)')
  })
})

describe('mountTeam: reduced motion', () => {
  it('settles the bubbles once in the closed jar without a ticker', () => {
    h = mountTeamHarness({ reduce: true })
    expect(teamGsap.ticks).toHaveLength(0)
    const settled = h.balls.map((el) => ballAt(el))
    for (const b of settled) {
      expect(b).not.toBeNull()
      if (!b) continue
      expect(b.x - b.r).toBeGreaterThanOrEqual(90 - 0.5)
      expect(b.x + b.r).toBeLessThanOrEqual(350 + 0.5)
      expect(b.y + b.r).toBeLessThanOrEqual(344 + 0.5)
    }
    /* resting: the lowest bubble lies on the floor */
    const lowest = Math.max(...settled.map((b) => (b ? b.y + b.r : 0)))
    expect(lowest).toBeCloseTo(344, 0)
    h.api.cta()
    expect(h.balls.map((el) => ballAt(el))).toEqual(settled)
  })
})
