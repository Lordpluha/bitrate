import { describe, expect, it } from 'vitest'
import { DEVICES } from './devices'

const tokensOf = (marker: string) =>
  DEVICES.filter(([m]) => m === marker)
    .flatMap(([, u]) => u.split(' '))
    .filter(Boolean)

describe('DEVICES', () => {
  it('styles every part of the hero device previews', () => {
    expect(new Set(DEVICES.map(([marker]) => marker))).toEqual(
      new Set([
        'devices',
        'laptop',
        'laptop-screen',
        'pv-viewport',
        'laptop-base',
        'handset',
        'handset-screen',
        'handset-island',
        'pv',
        'pv-frame',
        'pv-spot',
        'pv-dark',
        'pv-light',
        'pv-dim',
        'devices-note',
        'hero-devices',
      ]),
    )
  })

  it('pairs every entry with a marker and non-empty utilities', () => {
    for (const rule of DEVICES) {
      expect(rule).toHaveLength(2)
      const [marker, utilities] = rule
      expect(marker.trim().length).toBeGreaterThan(0)
      expect(utilities.trim().length).toBeGreaterThan(0)
    }
  })

  it('gives each display the exact proportions of its capture', () => {
    expect(tokensOf('pv-viewport')).toContain('aspect-[1440/900]')
    expect(tokensOf('handset-screen')).toContain('aspect-[390/844]')
  })

  it('shows only the capture that matches the current theme', () => {
    expect(tokensOf('pv-dark')).toEqual([
      'block',
      '[html.light_&]:hidden',
      '[html.dim_&]:hidden',
    ])
    expect(tokensOf('pv-light')).toEqual(['hidden', '[html.light_&]:block'])
    expect(tokensOf('pv-dim')).toEqual(['hidden', '[html.dim_&]:block'])
  })

  it('outlines the hotspots on hover and gives them a focus ring', () => {
    const spot = tokensOf('pv-spot')

    expect(spot).toContain('bg-transparent')
    expect(spot).toContain(
      '[&:hover]:[box-shadow:0_0_0_1.5px_var(--color-primary)]',
    )
    expect(spot).toContain('focus-visible:outline-2')
  })

  it('fades a new screen in unless motion is reduced', () => {
    const frame = tokensOf('pv-frame')

    expect(frame).toContain('animate-[landing-pv-in_0.28s_ease-out]')
    expect(frame).toContain('motion-reduce:animate-none')
  })

  it('centres only the handset on phones', () => {
    expect(tokensOf('hero-devices')).toContain('max-[820px]:flex!')
    expect(tokensOf('devices')).toContain('max-[820px]:justify-center')
    expect(tokensOf('handset')).toContain('max-[820px]:relative')
    expect(tokensOf('handset-screen')).toContain('max-[820px]:rounded-[18px]')
    expect(tokensOf('handset-island')).toContain('max-[820px]:w-[40px]')
  })

  it('places the handset above the laptop', () => {
    expect(tokensOf('handset')).toContain('z-[2]')
    expect(tokensOf('laptop')).toContain('absolute')
  })
})
