import { describe, expect, it } from 'vitest'
import { getLoginDestination } from './authRedirect'

describe('login destination edge cases', () => {
  it('falls back for a missing destination instead of throwing', () => {
    expect(getLoginDestination(undefined)).toBe('/dashboard')
    expect(getLoginDestination(null)).toBe('/dashboard')
  })

  it('rejects a relative destination without a leading slash', () => {
    expect(getLoginDestination('dashboard/music')).toBe('/dashboard')
  })

  it('rejects a destination with a control character', () => {
    expect(getLoginDestination('/dashboard/a\u0001b')).toBe('/dashboard')
    expect(getLoginDestination('/dashboard/a%01b')).toBe('/dashboard')
  })

  it('rejects a protocol-relative destination pointing at the placeholder host', () => {
    expect(getLoginDestination('//bitrate.invalid/dashboard/music')).toBe(
      '/dashboard',
    )
  })

  it('keeps a dashboard path that ends with a double slash', () => {
    expect(getLoginDestination('/dashboard/music//')).toBe('/dashboard/music//')
  })

  it('keeps the search and hash of the dashboard home itself', () => {
    expect(getLoginDestination('/dashboard?tab=plays#top')).toBe(
      '/dashboard?tab=plays#top',
    )
  })
})
