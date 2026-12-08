import { socialErrorKey } from './social-error-key'

describe('socialErrorKey', () => {
  it.each([
    ['oauth_account_exists', 'auth.social.failed.accountExists'],
    ['oauth_unavailable', 'auth.social.failed.unavailable'],
    ['oauth_email_missing', 'auth.social.failed.emailMissing'],
    ['legal_acceptance_required', 'auth.validation.legal'],
  ])('explains %s', (code, key) => {
    expect(socialErrorKey(code)).toBe(key)
  })

  it('falls back to the general message for anything else', () => {
    expect(socialErrorKey('oauth_failed')).toBe('auth.social.failed')
  })
})
