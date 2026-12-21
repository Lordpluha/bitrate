import { createI18n } from '@shared/i18n'
import { describe, expect, it } from 'vitest'
import {
  type ArtistProfile,
  artistProfileSchema,
  profileFormDefaults,
  socialLinkKeys,
  socialLinkLabels,
} from './profile.schema'

const profile: ArtistProfile = {
  id: '6f1c2b8e-3a4d-4e5f-8a9b-0c1d2e3f4a5b',
  username: 'nova',
  email: 'nova@example.com',
  bio: 'Synth duo',
  country: 'PL',
  socials: {
    website: 'https://nova.example',
    instagram: 'https://instagram.com/nova',
    x: 'https://x.com/nova',
    youtube: 'https://youtube.com/@nova',
    tiktok: 'https://tiktok.com/@nova',
    soundcloud: 'https://soundcloud.com/nova',
  },
  avatar: null,
  backgroundImage: null,
  verified: true,
  twoFactorEnabled: false,
  emailVerified: true,
  locale: 'en',
  updatedAt: '2026-10-28T12:00:00+02:00',
}

describe('socialLinkLabels', () => {
  it('has a translatable label for every social link', () => {
    const en = createI18n({ locale: 'en' }).t
    expect(socialLinkKeys.map((key) => en(socialLinkLabels[key]))).toEqual([
      'Website',
      'Instagram',
      'X',
      'YouTube',
      'TikTok',
      'SoundCloud',
    ])
  })
})

describe('artistProfileSchema', () => {
  it('keeps every field, socials included, with an offset timestamp', () => {
    expect(artistProfileSchema.parse(profile)).toEqual(profile)
  })

  it('rejects a social link that is not a URL', () => {
    const socials = { ...profile.socials, x: 'not a url' }
    expect(artistProfileSchema.safeParse({ ...profile, socials }).success).toBe(
      false,
    )
  })
})

describe('profileFormDefaults', () => {
  it('copies the stored values into the editor', () => {
    expect(profileFormDefaults(profile)).toEqual({
      username: 'nova',
      bio: 'Synth duo',
      country: 'PL',
      ...profile.socials,
    })
  })

  it('shows unset values as empty strings', () => {
    const bare: ArtistProfile = {
      ...profile,
      bio: null,
      country: null,
      socials: {},
    }
    expect(profileFormDefaults(bare)).toEqual({
      username: 'nova',
      bio: '',
      country: '',
      website: '',
      instagram: '',
      x: '',
      youtube: '',
      tiktok: '',
      soundcloud: '',
    })
  })
})
