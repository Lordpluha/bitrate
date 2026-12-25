import { describe, expect, it } from 'vitest'
import { GLITCH } from './glitch'

const tokens = GLITCH.flatMap(([, u]) => u.split(' ')).filter(Boolean)

describe('GLITCH', () => {
  it('styles only the glitch marker', () => {
    expect(GLITCH.length).toBeGreaterThan(0)
    expect(new Set(GLITCH.map(([marker]) => marker))).toEqual(
      new Set(['glitch']),
    )
  })

  it('pairs every entry with a marker and non-empty utilities', () => {
    for (const rule of GLITCH) {
      expect(rule).toHaveLength(2)
      const [marker, utilities] = rule
      expect(marker.trim().length).toBeGreaterThan(0)
      expect(utilities.trim().length).toBeGreaterThan(0)
    }
  })

  it('positions the hidden copies over the text', () => {
    expect(tokens).toContain('relative')
    expect(tokens).toContain('[&:is(span)]:inline-block')
    expect(tokens).toContain('[&::before]:[content:attr(data-text)]')
    expect(tokens).toContain('[&::after]:[content:attr(data-text)]')
    expect(tokens).toContain('[&::before]:opacity-[0]')
  })

  it('tints the two copies in different colours', () => {
    expect(tokens).toContain('[&::before]:text-magenta-500')
    expect(tokens).toContain('[&::after]:text-info')
  })

  it('shakes the text and tears both copies while glitching', () => {
    expect(tokens).toContain(
      '[&.is-glitching]:animate-[landing-g-shake_0.6s_steps(3)_both]',
    )
    expect(tokens).toContain(
      '[&.is-glitching::before]:animate-[landing-g-tear-a_0.6s_steps(2)_both]',
    )
    expect(tokens).toContain(
      '[&.is-glitching::after]:animate-[landing-g-tear-b_0.6s_steps(2)_both]',
    )
  })
})
