import { describe, expect, it } from 'vitest'
import { socialFailureKey } from './socialFailureKey'

describe('socialFailureKey', () => {
  it.each([
    ['oauth_account_exists', 'auth.social.failed.accountExists'],
    ['oauth_unavailable', 'auth.social.failed.unavailable'],
    ['oauth_state_mismatch', 'auth.social.failed.expired'],
    ['legal_acceptance_required', 'auth.social.failed.legal'],
  ])('explains %s', (code, key) => {
    expect(socialFailureKey(code)).toBe(key)
  })

  it('falls back to the general message for anything else', () => {
    expect(socialFailureKey('oauth_failed')).toBe('auth.social.failed.generic')
  })
})
