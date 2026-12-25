import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GITHUB_REPO_URL } from '../../model/links'
import { ballAt, CARD_HEIGHT, mountTeamHarness, pointer } from './team.fixture'

vi.mock('gsap', async () => {
  const { fakeGsap } = await import('./team.gsap.fixture')
  return { gsap: fakeGsap }
})

let h: ReturnType<typeof mountTeamHarness>
beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  h.teardown()
  vi.useRealTimers()
})

const enter = (target: EventTarget) => pointer({ target, type: 'pointerenter' })
const leave = (target: EventTarget) => pointer({ target, type: 'pointerleave' })
const ball = (i: number) => {
  const el = h.balls[i]
  if (!el) throw new Error(`no bubble ${i}`)
  return el
}
const isOpen = () => h.hc.classList.contains('open')
const hot = () => h.balls.filter((b) => b.classList.contains('hot'))

describe('mountTeam: hover card contents', () => {
  it("shows a person's card with their links", () => {
    h = mountTeamHarness()
    enter(ball(0))
    expect(isOpen()).toBe(true)
    expect(h.hc.textContent).toContain('Vladyslav Tesliuk')
    expect(h.hc.textContent).toContain('copy:team.bio_author')
    expect(h.hc.querySelector('span')?.textContent).toBe('VT')
    const links = [...h.hc.querySelectorAll('a')]
    expect(links.map((a) => a.href)).toEqual([
      'https://github.com/Lordpluha',
      GITHUB_REPO_URL,
    ])
    expect(links[0]?.target).toBe('_blank')
    expect(links[0]?.rel).toBe('noopener noreferrer')
    expect(links[0]?.textContent).toBe('copy:team.github ↗')
  })

  it('shows two letters of a stack piece in its avatar', () => {
    h = mountTeamHarness()
    enter(ball(3))
    expect(h.hc.querySelector('span')?.textContent).toBe('Ne')
    expect(h.hc.querySelectorAll('a')).toHaveLength(1)
  })

  it('marks only the hovered bubble', () => {
    h = mountTeamHarness()
    enter(ball(0))
    enter(ball(4))
    expect(hot()).toEqual([ball(4)])
    expect(h.hc.textContent).toContain('TanStack Start')
    expect(h.hc.textContent).not.toContain('Vladyslav')
  })
})

describe('mountTeam: hiding the card', () => {
  it('hides the card shortly after the pointer leaves', () => {
    h = mountTeamHarness()
    enter(ball(0))
    leave(ball(0))
    vi.advanceTimersByTime(139)
    expect(isOpen()).toBe(true)
    vi.advanceTimersByTime(1)
    expect(isOpen()).toBe(false)
    expect(hot()).toEqual([])
  })

  it('keeps the card open while the pointer is on it', () => {
    h = mountTeamHarness()
    enter(ball(0))
    leave(ball(0))
    enter(h.hc)
    vi.advanceTimersByTime(1000)
    expect(isOpen()).toBe(true)
    leave(h.hc)
    vi.advanceTimersByTime(140)
    expect(isOpen()).toBe(false)
  })

  it('keeps a card that a new hover replaced', () => {
    h = mountTeamHarness()
    enter(ball(0))
    leave(ball(0))
    enter(ball(1))
    vi.advanceTimersByTime(1000)
    expect(isOpen()).toBe(true)
  })

  it('drops a pending hide on unmount', () => {
    h = mountTeamHarness()
    enter(ball(0))
    leave(ball(0))
    h.dispose()
    vi.advanceTimersByTime(1000)
    expect(isOpen()).toBe(true)
  })

  it('closes the card when a bubble is grabbed and shows none while held', () => {
    h = mountTeamHarness()
    enter(ball(0))
    pointer({ target: ball(0), type: 'pointerdown' })
    expect(isOpen()).toBe(false)
    enter(ball(1))
    expect(isOpen()).toBe(false)
    pointer({ target: window, type: 'pointerup' })
    enter(ball(1))
    expect(isOpen()).toBe(true)
  })
})

describe('mountTeam: card placement', () => {
  it('sits above the bubble when there is room, else below, inside the pit', () => {
    h = mountTeamHarness()
    h.api.team()
    h.tick(120)
    let above = 0
    let below = 0
    for (const el of h.balls) {
      enter(el)
      h.tick()
      const b = ballAt(el)
      const m = /translate\((-?[\d.e+-]+)px, (-?[\d.e+-]+)px\)/.exec(
        h.hc.style.transform,
      )
      expect(b).not.toBeNull()
      expect(m).not.toBeNull()
      if (!b || !m) continue
      const fits = b.y - b.r - 14 > CARD_HEIGHT
      if (fits) above++
      else below++
      expect(Number(m[1])).toBeCloseTo(
        Math.max(8, Math.min(440 - 290 - 8, b.x - 145)),
        3,
      )
      expect(Number(m[2])).toBeCloseTo(
        fits ? b.y - b.r - 12 - CARD_HEIGHT : b.y + b.r + 12,
        3,
      )
    }
    expect(above).toBeGreaterThan(0)
    expect(below).toBeGreaterThan(0)
  })

  it('stops following once the card is hidden', () => {
    h = mountTeamHarness()
    h.api.team()
    enter(ball(0))
    h.tick()
    leave(ball(0))
    vi.advanceTimersByTime(140)
    h.hc.style.transform = ''
    h.tick()
    expect(h.hc.style.transform).toBe('')
  })
})
