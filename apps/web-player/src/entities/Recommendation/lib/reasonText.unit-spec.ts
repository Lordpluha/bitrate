import { describe, expect, it } from 'vitest'
import type { RecommendationReason } from '@/shared/api/recommendationReason'
import { createI18n } from '@/shared/i18n'
import { reasonText } from './reasonText'

const { t, tp } = createI18n({ locale: 'en' })
const text = (reason: RecommendationReason, exploration = false) =>
  reasonText({ exploration, reason, t, tp })

describe('reasonText', () => {
  it('names what a reason points at', () => {
    expect(
      text({ kind: 'SIMILAR_TO_TRACK', label: 'Night Drive', trackId: 't' }),
    ).toBe('Because you listened to Night Drive')
    expect(
      text({ artistId: 'a', kind: 'FOLLOWED_ARTIST', label: 'nova' }),
    ).toBe('From nova, whom you follow')
    expect(
      text({ genreId: 'g', kind: 'PICKED_GENRE', label: 'Synthwave' }),
    ).toBe('Because you like Synthwave')
  })

  it('falls back to a general line when the name is gone', () => {
    expect(text({ kind: 'SIMILAR_TO_TRACK', trackId: 't' })).toBe(
      'Like what you listen to',
    )
    expect(text({ artistId: 'a', kind: 'FOLLOWED_ARTIST' })).toBe(
      'From an artist you follow',
    )
    expect(text({ genreId: 'g', kind: 'PICKED_GENRE' })).toBe(
      'From a genre you picked',
    )
  })

  it('counts friends with the plural form', () => {
    expect(text({ friends: 1, kind: 'FRIENDS_LISTENING' })).toBe(
      '1 friend played this',
    )
    expect(text({ friends: 3, kind: 'FRIENDS_LISTENING' })).toBe(
      '3 friends played this',
    )
  })

  it('reads catalogue reasons and exploration picks', () => {
    expect(text({ kind: 'NEW_RELEASE' })).toBe('Fresh release')
    expect(text({ kind: 'POPULAR' })).toBe('Popular on Bitrate')
    expect(text({ kind: 'POPULAR' }, true)).toBe('Something new for you')
  })
})
