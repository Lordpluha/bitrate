import { describe, expect, it } from 'vitest'
import { FOCUS_RING } from './focus'
import { HEALTH } from './health'

const tokensOf = (marker: string) =>
  HEALTH.filter(([m]) => m === marker)
    .flatMap(([, u]) => u.split(' '))
    .filter(Boolean)

describe('HEALTH', () => {
  it('styles every part of the service health pill and panel', () => {
    expect(new Set(HEALTH.map(([marker]) => marker))).toEqual(
      new Set([
        'health',
        'hpill',
        'hdot',
        'goo',
        'blob',
        'b-pill',
        'b-panel',
        'hpanel',
        '#hrows',
        'hrow',
        'dots',
        'hstate',
      ]),
    )
  })

  it('pairs every entry with a marker and non-empty utilities', () => {
    for (const rule of HEALTH) {
      expect(rule).toHaveLength(2)
      const [marker, utilities] = rule
      expect(marker.trim().length).toBeGreaterThan(0)
      expect(utilities.trim().length).toBeGreaterThan(0)
    }
  })

  it('gives the pill a focus ring', () => {
    expect(HEALTH.filter(([m]) => m === 'hpill').map(([, u]) => u)).toContain(
      FOCUS_RING,
    )
  })

  it('keeps the panel hidden until the health widget opens', () => {
    const panel = tokensOf('hpanel')

    expect(panel).toContain('invisible')
    expect(panel).toContain('opacity-[0]')
    expect(panel).toContain('[.health.open_&]:visible')
  })

  it('blooms the blobs through the goo filter without catching clicks', () => {
    expect(tokensOf('health')).toEqual(['relative'])
    expect(tokensOf('goo')).toContain('[filter:url(#goo)]')
    expect(tokensOf('goo')).toContain('pointer-events-none')
    expect(tokensOf('blob')).toContain('absolute')
    expect(tokensOf('b-pill')).toContain('bottom-0')
    expect(tokensOf('b-panel')).toContain('[transform:scale(0.12,0.05)]')
  })

  it('scrolls the rows inside the panel', () => {
    expect(tokensOf('#hrows')).toContain('overflow-y-auto')
    expect(tokensOf('hrow')).toContain('grid')
    expect(tokensOf('hrow')).toContain('[&_small]:text-ellipsis')
  })

  it('hides the scene dots while the panel is open', () => {
    const dots = tokensOf('dots')

    expect(dots).toContain('[.is-health-open_&]:opacity-[0]')
    expect(dots).toContain('[.is-health-open_&]:pointer-events-none')
  })

  it('colours the state by its severity and pulses the dot', () => {
    const state = tokensOf('hstate')

    expect(state).toContain('text-success')
    expect(state).toContain('[&.w]:text-warning')
    expect(state).toContain('[&::before]:[background:currentColor]')
    expect(tokensOf('hdot')).toContain('animate-[landing-hping_2s_infinite]')
  })
})
