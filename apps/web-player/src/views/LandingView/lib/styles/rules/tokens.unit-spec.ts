import { describe, expect, it } from 'vitest'
import { TOKENS } from './tokens'

const tokensOf = (marker: string) =>
  TOKENS.filter(([m]) => m === marker)
    .flatMap(([, u]) => u.split(' '))
    .filter(Boolean)

describe('TOKENS', () => {
  it('styles the landing root and its fixed layers', () => {
    expect(new Set(TOKENS.map(([marker]) => marker))).toEqual(
      new Set(['landing', 'i', '#stage', 'grain', 'cursor-glow', 'sweep']),
    )
  })

  it('pairs every entry with a marker and non-empty utilities', () => {
    for (const rule of TOKENS) {
      expect(rule).toHaveLength(2)
      const [marker, utilities] = rule
      expect(marker.trim().length).toBeGreaterThan(0)
      expect(utilities.trim().length).toBeGreaterThan(0)
    }
  })

  it('aliases the palette on the landing root and fills the viewport', () => {
    const landing = tokensOf('landing')

    expect(landing).toContain('[--bg:var(--color-background)]')
    expect(landing).toContain('[--grain:0.07]')
    expect(landing).toContain('min-h-[100dvh]')
    expect(landing).toContain('bg-background')
  })

  it('softens grain and glow in the light and dim themes', () => {
    const landing = tokensOf('landing')

    expect(landing).toContain('[.light_&]:[--grain:0.035]')
    expect(landing).toContain(
      '[.dim_&]:[--glow:color-mix(in_srgb,var(--color-accent)_24%,transparent)]',
    )
  })

  it('lets the static landing scroll', () => {
    expect(tokensOf('landing')).toContain('[&.is-static]:overflow-auto')
  })

  it('draws icons as outlined strokes', () => {
    const icon = tokensOf('i')

    expect(icon).toContain('[&:is(svg)]:[fill:none]')
    expect(icon).toContain('[&:is(svg)]:[stroke:currentColor]')
  })

  it('pins the stage and its overlays to the viewport', () => {
    expect(tokensOf('#stage')).toContain('fixed')
    expect(tokensOf('#stage')).toContain('inset-0')
    expect(tokensOf('grain')).toContain('opacity-[var(--grain)]')
    expect(tokensOf('grain')).toContain('pointer-events-none')
    expect(tokensOf('cursor-glow')).toContain('w-[560px]')
    expect(tokensOf('cursor-glow')).toContain('pointer-events-none')
    expect(tokensOf('sweep')).toContain('[transform:translateX(-60vw)]')
  })

  it('layers the grain over the sweep over the cursor glow', () => {
    expect(tokensOf('grain')).toContain('z-[30]')
    expect(tokensOf('sweep')).toContain('z-[25]')
    expect(tokensOf('cursor-glow')).toContain('z-[1]')
  })
})
