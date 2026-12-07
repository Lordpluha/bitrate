import { readOAuthCallback } from './read-oauth-callback'

jest.mock('expo-linking', () => ({
  parse: (url: string) => ({
    queryParams: Object.fromEntries(new URL(url.replace('bitrate://', 'https://app/')).searchParams),
  }),
}))

describe('readOAuthCallback', () => {
  it('reads the one-time code', () => {
    expect(readOAuthCallback('bitrate://auth/callback?code=abc')).toEqual({ kind: 'code', code: 'abc' })
  })

  it('reads the error the API reported', () => {
    expect(readOAuthCallback('bitrate://auth/callback?error=oauth_account_exists')).toEqual({
      kind: 'error',
      error: 'oauth_account_exists',
    })
  })

  it('treats a redirect with neither as a failed sign-in', () => {
    expect(readOAuthCallback('bitrate://auth/callback')).toEqual({ kind: 'error', error: 'oauth_failed' })
  })
})
