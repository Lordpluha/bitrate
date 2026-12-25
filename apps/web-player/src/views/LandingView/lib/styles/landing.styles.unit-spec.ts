import { describe, expect, it } from 'vitest'
import { LANDING_RULES } from './landing.styles'
import { LATE } from './rules/late'
import { TOKENS } from './rules/tokens'

describe('LANDING_RULES', () => {
  it('starts with the token rules so every later group can override them', () => {
    expect(LANDING_RULES.slice(0, TOKENS.length)).toEqual(TOKENS)
  })

  it('ends with the late rules so they win over every earlier group', () => {
    expect(LANDING_RULES.slice(-LATE.length)).toEqual(LATE)
  })

  it('pairs every entry with a marker and non-empty utilities', () => {
    for (const [marker, utilities] of LANDING_RULES) {
      expect(marker.length).toBeGreaterThan(0)
      expect(utilities.trim().length).toBeGreaterThan(0)
    }
  })
})
