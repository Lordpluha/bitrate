import { describe, expect, it } from 'vitest'
import { LATE } from './late'

const tokensOf = (marker: string) =>
  LATE.filter(([m]) => m === marker)
    .flatMap(([, u]) => u.split(' '))
    .filter(Boolean)

describe('LATE', () => {
  it('overrides the hover-card bio, the intro and the scenes', () => {
    expect(new Set(LATE.map(([marker]) => marker))).toEqual(
      new Set(['hc-bio', 'intro', 'scene']),
    )
  })

  it('pairs every entry with a marker and non-empty utilities', () => {
    for (const rule of LATE) {
      expect(rule).toHaveLength(2)
      const [marker, utilities] = rule
      expect(marker.trim().length).toBeGreaterThan(0)
      expect(utilities.trim().length).toBeGreaterThan(0)
    }
  })

  it('sets the bio text inside a hover card', () => {
    const bio = tokensOf('hc-bio')

    expect(bio).toContain('[.hc_&]:mt-[10px]')
    expect(bio).toContain('[.hc_&]:text-foreground')
  })

  it('hides the intro once it is marked hidden or motion is reduced', () => {
    const intro = tokensOf('intro')

    expect(intro).toContain('[&[hidden]]:hidden')
    expect(intro).toContain('motion-reduce:hidden')
  })

  it('lays scenes out as plain visible blocks when motion is reduced', () => {
    const scene = tokensOf('scene')

    expect(scene).toContain('motion-reduce:relative')
    expect(scene).toContain('motion-reduce:visible')
    expect(scene).toContain('motion-reduce:h-[100vh]')
    expect(scene).toContain('motion-reduce:min-h-[640px]')
  })
})
