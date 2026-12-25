import { describe, expect, it } from '@jest/globals'
import { MODERATION_SYSTEM_PROMPT, ModerationOutputSchema } from './moderation-output.schema'

describe('ModerationOutputSchema', () => {
  it('accepts a verdict with a known category', () => {
    expect(ModerationOutputSchema.parse({ allowed: false, category: 'spam' })).toEqual({
      allowed: false,
      category: 'spam',
    })
  })

  it.each([
    [{ category: 'none' }],
    [{ allowed: 'yes', category: 'none' }],
    [{ allowed: true }],
    [{ allowed: true, category: 'politics' }],
  ])('rejects a verdict without a boolean flag or a known category (%j)', (verdict) => {
    expect(ModerationOutputSchema.safeParse(verdict).success).toBe(false)
  })
})

describe('MODERATION_SYSTEM_PROMPT', () => {
  it('spells out the screening rules over several lines', () => {
    expect(MODERATION_SYSTEM_PROMPT.split('\n').length).toBeGreaterThan(1)
    expect(MODERATION_SYSTEM_PROMPT).toContain('category "instructions"')
  })
})
