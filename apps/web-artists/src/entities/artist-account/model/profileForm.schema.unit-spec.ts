import { describe, expect, it } from 'vitest'
import { type ProfileFormValues, profileFormSchema } from './profile.schema'

const valid: ProfileFormValues = {
  username: 'nova',
  bio: '',
  country: '',
  website: '',
  instagram: '',
  x: '',
  youtube: '',
  tiktok: '',
  soundcloud: '',
}

const messagesFor = (values: Partial<ProfileFormValues>) => {
  const result = profileFormSchema.safeParse({ ...valid, ...values })
  return result.success ? [] : result.error.issues.map((issue) => issue.message)
}

describe('profileFormSchema username', () => {
  it('accepts names of 3 to 50 allowed characters, trimmed', () => {
    expect(messagesFor({ username: 'a.b' })).toEqual([])
    expect(messagesFor({ username: 'A_b-9.z' })).toEqual([])
    expect(messagesFor({ username: 'a'.repeat(50) })).toEqual([])
    expect(profileFormSchema.parse({ ...valid, username: '  nova  ' })).toEqual(
      { ...valid, username: 'nova' },
    )
  })

  it('rejects names that are too short or too long', () => {
    expect(messagesFor({ username: 'ab' })).toEqual(['profile.validation.min'])
    expect(messagesFor({ username: '  ab  ' })).toEqual([
      'profile.validation.min',
    ])
    expect(messagesFor({ username: 'a'.repeat(51) })).toEqual([
      'profile.validation.max',
    ])
  })

  it('rejects names with characters outside the allowed set anywhere', () => {
    expect(messagesFor({ username: '!nova' })).toEqual([
      'profile.validation.chars',
    ])
    expect(messagesFor({ username: 'nova!' })).toEqual([
      'profile.validation.chars',
    ])
    expect(messagesFor({ username: 'no va' })).toEqual([
      'profile.validation.chars',
    ])
  })
})

describe('profileFormSchema bio', () => {
  it('allows up to 500 characters', () => {
    expect(messagesFor({ bio: 'x'.repeat(500) })).toEqual([])
    expect(messagesFor({ bio: 'x'.repeat(501) })).toEqual([
      'profile.validation.bio',
    ])
  })
})

describe('profileFormSchema links', () => {
  it('accepts an empty link or an https URL, trimmed', () => {
    expect(messagesFor({ website: '', x: 'https://x.com/nova' })).toEqual([])
    expect(messagesFor({ instagram: 'https://ab' })).toEqual([])
    expect(
      profileFormSchema.parse({ ...valid, youtube: '  https://y.tube/a  ' })
        .youtube,
    ).toBe('https://y.tube/a')
  })

  it('rejects anything but a whole https URL', () => {
    for (const link of [
      'http://nova.example',
      'nova.example',
      'see https://nova.example',
      'https://nova.example extra',
      'https://',
    ])
      expect(messagesFor({ soundcloud: link })).toEqual([
        'profile.validation.https',
      ])
  })
})
