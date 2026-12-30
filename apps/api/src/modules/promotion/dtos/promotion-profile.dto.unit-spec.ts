import { describe, expect, it } from '@jest/globals'
import { PROMOTION_VALIDATION } from '../promotion.errors'
import { PromotionProfileSchema } from './promotion-profile.dto'

const profile = {
  goal: 'BUZZ',
  channels: ['INSTAGRAM', 'TELEGRAM'],
  weeklyHours: 3,
  countries: ['UA', 'PL'],
  audience: 'Late-night listeners',
  voiceWords: ['calm', 'direct'],
  voiceExamples: ['Wrote this one at 3 a.m.'],
}
const issues = (input: unknown) =>
  PromotionProfileSchema.safeParse(input).error?.issues.map((i) => i.message) ?? []

describe('PromotionProfileSchema', () => {
  it('accepts a known voice form or none, and refuses any other', () => {
    expect(PromotionProfileSchema.parse(profile).voiceForm).toBeUndefined()
    expect(issues({ ...profile, voiceForm: 'FEMININE' })).toEqual([])
    expect(issues({ ...profile, voiceForm: 'OTHER' })).toHaveLength(1)
  })

  it('accepts a complete profile', () => {
    expect(PromotionProfileSchema.safeParse(profile).success).toBe(true)
  })

  it('refuses contact details in examples and the audience', () => {
    expect(issues({ ...profile, voiceExamples: ['DM me at me@band.com'] })).toEqual([
      PROMOTION_VALIDATION.CONTACT_DETAILS,
    ])
    expect(issues({ ...profile, audience: 'fans of @bigcurator' })).toEqual([
      PROMOTION_VALIDATION.CONTACT_DETAILS,
    ])
  })

  it('refuses a repeated channel, no channel, and unknown fields', () => {
    expect(issues({ ...profile, channels: ['INSTAGRAM', 'INSTAGRAM'] })).toEqual([
      PROMOTION_VALIDATION.DUPLICATE_CHANNELS,
    ])
    expect(PromotionProfileSchema.safeParse({ ...profile, channels: [] }).success).toBe(false)
    expect(PromotionProfileSchema.safeParse({ ...profile, email: 'x' }).success).toBe(false)
  })
})
