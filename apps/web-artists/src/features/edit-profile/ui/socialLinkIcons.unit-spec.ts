import { socialLinkKeys } from '@entities/artist-account'
import { describe, expect, it } from 'vitest'
import { socialLinkIcons } from './socialLinkIcons'

describe('socialLinkIcons', () => {
  it('has a distinct icon for every social link', () => {
    const icons = socialLinkKeys.map((key) => socialLinkIcons[key])
    for (const icon of icons) expect(icon).toBeTruthy()
    expect(new Set(icons).size).toBe(socialLinkKeys.length)
  })
})
