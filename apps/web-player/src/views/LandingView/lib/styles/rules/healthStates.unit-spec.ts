import { describe, expect, it } from 'vitest'
import { HEALTH_STATES } from './healthStates'

const tokensOf = (marker: string) =>
  HEALTH_STATES.filter(([m]) => m === marker)
    .flatMap(([, u]) => u.split(' '))
    .filter(Boolean)

describe('HEALTH_STATES', () => {
  it('styles the dot, the state label and the rows', () => {
    expect(new Set(HEALTH_STATES.map(([marker]) => marker))).toEqual(
      new Set(['hdot', 'hstate', 'hrow']),
    )
  })

  it('pairs every entry with a marker and non-empty utilities', () => {
    for (const rule of HEALTH_STATES) {
      expect(rule).toHaveLength(2)
      const [marker, utilities] = rule
      expect(marker.trim().length).toBeGreaterThan(0)
      expect(utilities.trim().length).toBeGreaterThan(0)
    }
  })

  it('colours the dot per status and stops its pulse', () => {
    const dot = tokensOf('hdot')

    expect(dot).toContain('[&.is-checking]:bg-muted-foreground')
    expect(dot).toContain('[&.is-checking]:animate-[none]')
    expect(dot).toContain('[&.is-degraded]:bg-warning')
    expect(dot).toContain('[&.is-degraded]:animate-[none]')
    expect(dot).toContain('[&.is-unreachable]:bg-destructive')
    expect(dot).toContain('[&.is-unreachable]:animate-[none]')
  })

  it('colours the state label per status', () => {
    expect(tokensOf('hstate')).toEqual([
      '[&.is-checking]:text-muted-foreground',
      '[&.is-degraded]:text-warning',
      '[&.is-unreachable]:text-destructive',
    ])
  })

  it('drops the state column and last border of a single-service row', () => {
    expect(tokensOf('hrow')).toEqual([
      '[&.is-single]:grid-cols-[minmax(0,1fr)_auto]',
      '[&.is-single:last-child]:[border-bottom:0]',
    ])
  })
})
