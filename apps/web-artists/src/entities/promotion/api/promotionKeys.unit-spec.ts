import { describe, expect, it } from 'vitest'
import { promotionKeys } from './promotionKeys'

const base = ['releases', 'artist-1', 'promotion']

describe('promotionKeys', () => {
  it('scopes every key under the artist releases', () => {
    expect(promotionKeys.all('artist-1')).toEqual(base)
  })

  it('builds the artist-wide keys', () => {
    expect(promotionKeys.profile('artist-1')).toEqual([...base, 'profile'])
    expect(promotionKeys.allowance('artist-1')).toEqual([...base, 'allowance'])
    expect(promotionKeys.calendar('artist-1')).toEqual([...base, 'calendar'])
  })

  it('builds the per-release plan and per-step posts keys', () => {
    expect(promotionKeys.plan('artist-1', 'release-1')).toEqual([
      ...base,
      'plan',
      'release-1',
    ])
    expect(promotionKeys.posts('artist-1', 'step-1')).toEqual([
      ...base,
      'posts',
      'step-1',
    ])
  })
})
