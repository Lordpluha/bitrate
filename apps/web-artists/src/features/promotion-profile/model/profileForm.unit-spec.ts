import type { PromotionProfile } from '@entities/promotion'
import { describe, expect, it } from 'vitest'
import {
  profileFormDefaults,
  profileFormSchema,
  toProfileInput,
} from './profileForm'

const valid = {
  goal: 'BUZZ' as const,
  channels: ['INSTAGRAM' as const],
  weeklyHours: 3,
  countries: 'ua, pl',
  audience: 'Late-night listeners',
  voiceWords: 'calm, direct, warm',
  examples: ['Wrote this one at 3 a.m.', '', ''],
  voiceForm: 'FEMININE' as const,
}

const issues = (values: object) => {
  const result = profileFormSchema.safeParse(values)
  return result.success ? [] : result.error.issues.map((issue) => issue.message)
}

describe('promotion profile form', () => {
  it('turns the entries into the API body', () => {
    expect(toProfileInput(profileFormSchema.parse(valid))).toEqual({
      goal: 'BUZZ',
      channels: ['INSTAGRAM'],
      weeklyHours: 3,
      countries: ['UA', 'PL'],
      audience: 'Late-night listeners',
      voiceWords: ['calm', 'direct', 'warm'],
      voiceExamples: ['Wrote this one at 3 a.m.'],
      voiceForm: 'FEMININE',
    })
  })

  it('needs at least one channel and whole hours from 1 to 40', () => {
    expect(issues({ ...valid, channels: [], weeklyHours: 0 })).toEqual([
      'promotion.profile.channelsError',
      'promotion.profile.weeklyError',
    ])
  })

  it('refuses country names, more than three voice words and contact details', () => {
    expect(
      issues({
        ...valid,
        countries: 'Ukraine',
        voiceWords: 'a, b, c, d',
        examples: ['Listen at bitrate.fm/afterglow', '', ''],
      }),
    ).toEqual([
      'promotion.profile.countriesError',
      'promotion.profile.voiceWordsError',
      'validation.promotion.contact_details',
    ])
  })

  it('fills an empty form for an artist without a profile', () => {
    expect(profileFormDefaults(null)).toMatchObject({
      channels: [],
      weeklyHours: 2,
      examples: ['', '', ''],
    })
  })
})

const saved: PromotionProfile = {
  goal: 'STREAMS',
  channels: ['TIKTOK'],
  weeklyHours: 5,
  countries: ['UA', 'PL'],
  audience: 'Night owls',
  voiceWords: ['calm', 'warm'],
  voiceExamples: ['First example'],
  voiceForm: 'MASCULINE',
  updatedAt: '2026-12-01T10:00:00Z',
}

describe('promotion profile form defaults', () => {
  it('fills every field of a blank form', () => {
    expect(profileFormDefaults(null)).toEqual({
      goal: 'BUZZ',
      channels: [],
      weeklyHours: 2,
      countries: '',
      audience: '',
      voiceWords: '',
      examples: ['', '', ''],
      voiceForm: 'NEUTRAL',
    })
  })

  it('fills the form from a saved profile', () => {
    expect(profileFormDefaults(saved)).toEqual({
      goal: 'STREAMS',
      channels: ['TIKTOK'],
      weeklyHours: 5,
      countries: 'UA, PL',
      audience: 'Night owls',
      voiceWords: 'calm, warm',
      examples: ['First example', '', ''],
      voiceForm: 'MASCULINE',
    })
  })
})

describe('promotion profile list fields', () => {
  it('accepts empty lists and ignores blank entries', () => {
    const values = profileFormSchema.parse({
      ...valid,
      countries: 'ua, , pl,',
      voiceWords: '',
    })
    expect(toProfileInput(values)).toMatchObject({
      countries: ['UA', 'PL'],
      voiceWords: [],
    })
  })

  it('accepts up to five country codes, not six', () => {
    expect(issues({ ...valid, countries: 'ua, pl, de, fr, it' })).toEqual([])
    expect(issues({ ...valid, countries: 'ua, pl, de, fr, it, es' })).toEqual([
      'promotion.profile.countriesError',
    ])
  })

  it('refuses a list where only some entries are country codes', () => {
    expect(issues({ ...valid, countries: 'ua, Poland' })).toEqual([
      'promotion.profile.countriesError',
    ])
  })

  it('accepts voice words up to 30 characters, not longer', () => {
    expect(issues({ ...valid, voiceWords: `calm, ${'w'.repeat(30)}` })).toEqual(
      [],
    )
    expect(issues({ ...valid, voiceWords: `calm, ${'w'.repeat(31)}` })).toEqual(
      ['promotion.profile.voiceWordsError'],
    )
  })
})

describe('promotion profile API body', () => {
  it('trims the audience and examples, and sends a blank audience as null', () => {
    const values = profileFormSchema.parse({
      ...valid,
      audience: '   ',
      examples: ['  First  ', ' ', 'Second '],
    })
    expect(toProfileInput(values)).toMatchObject({
      audience: null,
      voiceExamples: ['First', 'Second'],
    })
  })
})
