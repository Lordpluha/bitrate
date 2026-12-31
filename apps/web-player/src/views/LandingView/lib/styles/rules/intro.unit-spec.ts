import { describe, expect, it } from 'vitest'
import { INTRO } from './intro'

const tokensOf = (marker: string) =>
  INTRO.filter(([m]) => m === marker)
    .flatMap(([, u]) => u.split(' '))
    .filter(Boolean)

describe('INTRO', () => {
  it('styles the intro overlay, its logo layer and the mono caption', () => {
    expect(new Set(INTRO.map(([marker]) => marker))).toEqual(
      new Set(['intro', 'intro-ll', 'mono']),
    )
  })

  it('pairs every entry with a marker and non-empty utilities', () => {
    for (const rule of INTRO) {
      expect(rule).toHaveLength(2)
      const [marker, utilities] = rule
      expect(marker.trim().length).toBeGreaterThan(0)
      expect(utilities.trim().length).toBeGreaterThan(0)
    }
  })

  it('covers the whole screen above the scenes and centres the logo', () => {
    const intro = tokensOf('intro')

    expect(intro).toContain('fixed')
    expect(intro).toContain('inset-0')
    expect(intro).toContain('z-[90]')
    expect(intro).toContain('[place-content:center]')
  })

  it('hides the intro on the static landing', () => {
    expect(tokensOf('intro')).toContain('[.is-static_&]:hidden')
  })

  it('stretches the logo layer over the overlay', () => {
    expect(tokensOf('intro-ll')).toEqual(['absolute', 'inset-0'])
  })

  it('places the mono caption below the logo only inside the intro', () => {
    expect(tokensOf('mono')).toEqual([
      '[.intro_&]:top-[calc(50%_+_min(100vw,100vh)_*_0.15_+_62px)]',
    ])
  })
})
