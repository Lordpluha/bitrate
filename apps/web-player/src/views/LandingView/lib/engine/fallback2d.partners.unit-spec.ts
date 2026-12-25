import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountPartners2d } from './fallback2d'
import { engineHarness, ticker } from './fallback2d.fixture'
import {
  expectPlacement,
  partnerZone,
  placement,
  pointerAt,
} from './fallback2d.partners.fixture'

vi.mock('gsap', async () => {
  const { ticker } = await import('./fallback2d.fixture')
  return { gsap: { ticker } }
})

let h: ReturnType<typeof engineHarness> | undefined

const mount = ({ reduce = false }: { reduce?: boolean } = {}) => {
  h = engineHarness({ reduce })
  const { zone, capture } = partnerZone({ root: h.root })
  const reset = mountPartners2d(h.ctx)
  const bubbles = [...zone.children].filter(
    (el): el is HTMLElement => el instanceof HTMLElement,
  )
  return { harness: h, zone, capture, reset, bubbles }
}

afterEach(() => {
  h?.teardown()
  h = undefined
})

/** Bubble 0 starts at the zone's right edge, three quarters of its width from the centre. */
const FIRST = { x: 1250, y: 400 } as const
/** Bubble 0 held at FIRST for one frame: it stays put apart from its neighbours' collisions. */
const HELD = [1206.937867, 344.861494] as const

describe('mountPartners2d bubbles', () => {
  it('throws when the landing has no partner zone', () => {
    h = engineHarness()
    const ctx = h.ctx
    expect(() => mountPartners2d(ctx)).toThrow('#partnerZone')
  })

  it('puts 22 labelled partner bubbles of five sizes in the zone', () => {
    const { bubbles } = mount()

    expect(bubbles).toHaveLength(22)
    expect(bubbles.every((b) => b.classList.contains('ball'))).toBe(true)
    expect(bubbles.every((b) => b.classList.contains('tech'))).toBe(true)
    expect(bubbles.slice(0, 5).map((b) => b.style.width)).toEqual([
      '88px',
      '124px',
      '160px',
      '106px',
      '142px',
    ])
    expect(bubbles.slice(0, 5).map((b) => b.style.height)).toEqual([
      '88px',
      '124px',
      '160px',
      '106px',
      '142px',
    ])
    expect(bubbles.slice(0, 5).map((b) => b.style.font)).toEqual([
      '700 12px/1 var(--font-display)',
      '700 12px/1 var(--font-display)',
      '700 16px/1 var(--font-display)',
      '700 12px/1 var(--font-display)',
      '700 16px/1 var(--font-display)',
    ])
  })

  it('paints each bubble in its partner mark, cycling through the marks', () => {
    const { bubbles } = mount()
    const sync = bubbles[3]

    expect(bubbles.map((b) => b.textContent).slice(0, 11)).toEqual([
      'ON AIR',
      'LABEL',
      'STUDIO',
      'SYNC',
      'LIVE',
      'FM',
      'DSP',
      'MIX',
      'WAVE',
      'B-SIDE',
      'ON AIR',
    ])
    expect(sync?.style.color).toBe('var(--color-green-950)')
    expect(sync?.style.background).toMatch(/var\(--color-green-500\)$/)
    expect(sync?.style.background).toContain('var(--color-white) 55%')
  })

  it('removes the bubbles and stops the ticker on dispose', () => {
    const { harness, zone } = mount()
    expect(ticker.fns.size).toBe(1)

    harness.dispose()

    expect(zone.children).toHaveLength(0)
    expect(ticker.fns.size).toBe(0)
  })
})

describe('mountPartners2d dragging', () => {
  it('grabs a bubble under the pointer and captures the pointer', () => {
    const { harness, zone, capture } = mount()
    pointerAt({ zone, type: 'pointerdown', ...FIRST })

    expect(harness.ctx.state.dragging).toBe(true)
    expect(capture).toHaveBeenCalledWith(7)
  })

  it('keeps a grabbed bubble at a pointer that has not moved', () => {
    const { zone } = mount()
    pointerAt({ zone, type: 'pointerdown', ...FIRST })
    ticker.frame()

    expectPlacement({
      actual: placement(zone.children[0]),
      expected: HELD,
    })
  })

  it('grabs nothing exactly on a bubble edge', () => {
    const { harness, zone } = mount()
    pointerAt({ zone, type: 'pointerdown', x: FIRST.x - 44, y: FIRST.y })

    expect(harness.ctx.state.dragging).toBe(false)
  })

  it('grabs nothing on empty space', () => {
    const { harness, zone, capture } = mount()
    pointerAt({ zone, type: 'pointerdown', x: 500, y: 400 })

    expect(harness.ctx.state.dragging).toBe(false)
    expect(capture).not.toHaveBeenCalled()
  })

  it.each(['pointerup', 'pointercancel'])('lets go on %s', (type) => {
    const { harness, zone } = mount()
    pointerAt({ zone, type: 'pointerdown', ...FIRST })
    pointerAt({ zone, type })

    expect(harness.ctx.state.dragging).toBe(false)
  })

  it('stops listening once the signal aborts', () => {
    const { harness, zone } = mount()
    pointerAt({ zone, type: 'pointerdown', ...FIRST })
    harness.abort()
    pointerAt({ zone, type: 'pointermove', x: 600, y: 300 })
    pointerAt({ zone, type: 'pointerup' })
    pointerAt({ zone, type: 'pointercancel' })
    pointerAt({ zone, type: 'pointerleave' })
    ticker.frame()

    expect(harness.ctx.state.dragging).toBe(true)
    expectPlacement({
      actual: placement(zone.children[0]),
      expected: HELD,
    })
  })

  it('keeps a free pointer once the signal aborts, even after it leaves', () => {
    const { harness, zone } = mount()
    pointerAt({ zone, type: 'pointermove', x: FIRST.x + 30, y: FIRST.y })
    harness.abort()
    pointerAt({ zone, type: 'pointerleave' })
    ticker.frame()

    expectPlacement({
      actual: placement(zone.children[0]),
      expected: [1177.821036, 341.30648],
    })
  })

  it('ignores the pointer after unmount', () => {
    const { harness, zone, capture } = mount()
    harness.dispose()
    pointerAt({ zone, type: 'pointerdown', ...FIRST })

    expect(harness.ctx.state.dragging).toBe(false)
    expect(capture).not.toHaveBeenCalled()
  })
})
