import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountTeamHarness, pointer } from './team.fixture'
import { callsOn, finishTimelines, teamGsap } from './team.gsap.fixture'

vi.mock('gsap', async () => {
  const { fakeGsap } = await import('./team.gsap.fixture')
  return { gsap: fakeGsap }
})

let h: ReturnType<typeof mountTeamHarness>
afterEach(() => h.teardown())

const key = (k: string) => {
  const e = new KeyboardEvent('keydown', { key: k, cancelable: true })
  h.lid.dispatchEvent(e)
  return e
}
const lastLidSet = () => callsOn({ method: 'set', target: h.lid }).at(-1)?.vars
/** Tweens of the jar's own state (the lid's turns), not of an element. */
const turnTweens = () =>
  teamGsap.calls.filter((c) => c.method === 'to' && 'turns' in c.vars)
/** Timeline steps that turn the lid's thread (screwing it on). */
const threadSteps = () =>
  teamGsap.calls.filter((c) => c.method === 'tl.to' && 'turns' in c.vars)
const keyboardClick = () => pointer({ target: h.lid, type: 'click', detail: 0 })
const openByKeys = () => {
  for (let i = 0; i < 30 && h.lid.getAttribute('aria-pressed') !== 'true'; i++)
    key('ArrowRight')
}

describe('mountTeam: lid by keyboard', () => {
  it('turns the lid up the thread with the right arrow', () => {
    h = mountTeamHarness()
    h.api.team()
    expect(key('ArrowRight').defaultPrevented).toBe(true)
    /* the seal is stiff: 0.125 of a turn only moves it 0.04375 */
    expect(lastLidSet()?.y).toBeCloseTo(-0.04375 * 7 * 0.5)
    expect(lastLidSet()?.x).toBe(0)
    expect(lastLidSet()?.rotate).toBeCloseTo(
      Math.sin(0.04375 * Math.PI * 2) * 0.6,
    )
    expect(h.lid.style.getPropertyValue('--twist')).toBe('4.8125px')
  })

  it('cannot turn tighter than screwed down', () => {
    h = mountTeamHarness()
    h.api.team()
    expect(key('ArrowLeft').defaultPrevented).toBe(true)
    expect(lastLidSet()?.y).toBe(0)
  })

  it('ignores other keys', () => {
    h = mountTeamHarness()
    h.api.team()
    const before = teamGsap.calls.length
    expect(key('Enter').defaultPrevented).toBe(false)
    expect(teamGsap.calls).toHaveLength(before)
  })

  it('pops the lid off at the end of the thread', () => {
    h = mountTeamHarness()
    h.api.team()
    expect(h.lid.getAttribute('aria-pressed')).toBeNull()
    openByKeys()
    expect(h.lid.getAttribute('aria-pressed')).toBe('true')
    expect(h.hint?.hidden).toBe(true)
    expect(h.vibrate).toHaveBeenCalledWith(18)
    const [hop, lean] = callsOn({ method: 'tl.to', target: h.lid })
    expect(hop?.vars).toMatchObject({ y: '-=13', rotate: -6, duration: 0.16 })
    expect(lean?.vars).toMatchObject({
      transformOrigin: '100% 50%',
      x: 9,
      y: 35,
      rotate: -90,
      duration: 0.6,
    })
    expect(key('ArrowRight').defaultPrevented).toBe(false)
  })
})

describe('mountTeam: lid by click', () => {
  it('unscrews on keyboard activation, then pops off', () => {
    h = mountTeamHarness()
    h.api.team()
    keyboardClick()
    const [unscrew] = turnTweens()
    expect(unscrew?.vars.turns).toBe(1.5)
    expect(unscrew?.vars.duration).toBeCloseTo(1.3)
    expect(h.lid.getAttribute('aria-pressed')).toBe('true')
  })

  it('unscrews faster from a lid already loosened', () => {
    h = mountTeamHarness()
    h.api.team()
    key('ArrowRight')
    keyboardClick()
    expect(turnTweens()[0]?.vars.duration).toBeCloseTo(
      1.1 * (1 - 0.04375 / 1.5) + 0.2,
    )
  })

  it('does nothing on a pointer click while the lid is on', () => {
    h = mountTeamHarness()
    h.api.team()
    pointer({ target: h.lid, type: 'click', detail: 1 })
    expect(turnTweens()).toHaveLength(0)
    expect(h.lid.getAttribute('aria-pressed')).toBeNull()
  })

  it('waits for the lid to land before it can go back on', () => {
    h = mountTeamHarness()
    h.api.team()
    keyboardClick()
    keyboardClick()
    expect(turnTweens()).toHaveLength(1)
    expect(h.lid.getAttribute('aria-pressed')).toBe('true')
  })

  it('screws a leaning lid back on with a tap', () => {
    h = mountTeamHarness()
    h.api.team()
    keyboardClick()
    finishTimelines()
    pointer({ target: h.lid, type: 'click', detail: 1 })
    const seat = callsOn({ method: 'tl.to', target: h.lid }).at(-1)
    expect(seat?.vars).toMatchObject({
      x: 0,
      y: -1.5 * 7 * 0.5,
      rotate: 0,
      duration: 0.55,
    })
    expect(h.lid.getAttribute('aria-pressed')).toBe('false')
    const [tighten] = threadSteps()
    expect(tighten?.vars).toMatchObject({ turns: 0, duration: 0.9 })
    expect(lastLidSet()?.y).toBe(0)
    /* still settling: keys wait until the lid is seated */
    expect(key('ArrowRight').defaultPrevented).toBe(false)
    finishTimelines()
    expect(key('ArrowRight').defaultPrevented).toBe(true)
  })

  it('moves the lid at once with reduced motion', () => {
    h = mountTeamHarness({ reduce: true })
    keyboardClick()
    expect(turnTweens()[0]?.vars.duration).toBe(0)
    const pop = callsOn({ method: 'tl.to', target: h.lid })
    expect(pop.map((c) => c.vars.duration)).toEqual([0, 0])
    finishTimelines()
    keyboardClick()
    const all = callsOn({ method: 'tl.to', target: h.lid })
    expect(all.at(-1)?.vars.duration).toBe(0)
    expect(threadSteps()[0]?.vars.duration).toBe(0)
  })
})
