import * as Linking from 'expo-linking'

import { readOAuthCallback } from './read-oauth-callback'

jest.mock('expo-linking', () => ({ parse: jest.fn() }))

const parsed = (queryParams: Record<string, unknown> | null) =>
  jest.mocked(Linking.parse).mockReturnValue({ queryParams } as never)

describe('readOAuthCallback', () => {
  it('reads the one-time code', () => {
    parsed({ code: 'abc' })

    expect(readOAuthCallback('bitrate://auth/callback?code=abc')).toEqual({ kind: 'code', code: 'abc' })
    expect(Linking.parse).toHaveBeenCalledWith('bitrate://auth/callback?code=abc')
  })

  it('prefers the code when both came back', () => {
    parsed({ code: 'abc', error: 'oauth_failed' })

    expect(readOAuthCallback('bitrate://auth/callback')).toEqual({ kind: 'code', code: 'abc' })
  })

  it('reads the error the API reported', () => {
    parsed({ error: 'oauth_account_exists' })

    expect(readOAuthCallback('bitrate://auth/callback')).toEqual({
      kind: 'error',
      error: 'oauth_account_exists',
    })
  })

  it.each([
    ['no query at all', null],
    ['an empty code and no error', { code: '' }],
    ['an empty error', { error: '' }],
    ['repeated parameters', { code: ['a', 'b'], error: ['x', 'y'] }],
  ])('treats %s as a failed sign-in', (_label, query) => {
    parsed(query)

    expect(readOAuthCallback('bitrate://auth/callback')).toEqual({ kind: 'error', error: 'oauth_failed' })
  })
})
