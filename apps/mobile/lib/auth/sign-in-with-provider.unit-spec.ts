import * as WebBrowser from 'expo-web-browser'

import { createPkce } from './create-pkce'
import { exchangeOAuthCode } from './exchange-oauth-code'
import { signInWithProvider } from './sign-in-with-provider'

jest.mock('expo-web-browser', () => ({ openAuthSessionAsync: jest.fn() }))
jest.mock('./create-pkce', () => ({ createPkce: jest.fn() }))
jest.mock('./exchange-oauth-code', () => ({ exchangeOAuthCode: jest.fn() }))
jest.mock('@/lib/api/config', () => ({ API_BASE_URL: 'https://api.example.com' }))
jest.mock('expo-linking', () => ({
  parse: (url: string) => ({
    queryParams: Object.fromEntries(new URL(url.replace('bitrate://', 'https://app/')).searchParams),
  }),
}))

const browserReturns = (result: unknown) =>
  jest.mocked(WebBrowser.openAuthSessionAsync).mockResolvedValue(result as never)

describe('signInWithProvider', () => {
  beforeEach(() => {
    jest.mocked(createPkce).mockResolvedValue({ verifier: 'the-verifier', challenge: 'the-challenge' })
    jest.mocked(exchangeOAuthCode).mockReset()
  })

  it('opens the native start URL with only the challenge and waits for the app redirect', async () => {
    browserReturns({ type: 'cancel' })

    await signInWithProvider({ provider: 'google' })

    expect(WebBrowser.openAuthSessionAsync).toHaveBeenCalledWith(
      'https://api.example.com/api/v1/auth/oauth/google?acceptLegal=true&client=native&codeChallenge=the-challenge',
      'bitrate://auth/callback',
    )
  })

  it('redeems the code with the verifier it kept', async () => {
    browserReturns({ type: 'success', url: 'bitrate://auth/callback?code=one-time' })
    jest.mocked(exchangeOAuthCode).mockResolvedValue({ kind: 'two-factor' })

    await expect(signInWithProvider({ provider: 'facebook' })).resolves.toEqual({ kind: 'two-factor' })
    expect(exchangeOAuthCode).toHaveBeenCalledWith({ code: 'one-time', codeVerifier: 'the-verifier' })
  })

  it('reports the error the API sent back without exchanging anything', async () => {
    browserReturns({ type: 'success', url: 'bitrate://auth/callback?error=oauth_account_exists' })

    await expect(signInWithProvider({ provider: 'google' })).resolves.toEqual({
      kind: 'failed',
      error: 'oauth_account_exists',
    })
    expect(exchangeOAuthCode).not.toHaveBeenCalled()
  })

  it.each([
    ['the browser was dismissed', { type: 'dismiss' }],
    ['the user cancelled at the provider', { type: 'success', url: 'bitrate://auth/callback?error=oauth_cancelled' }],
  ])('treats it as cancelled when %s', async (_label, result) => {
    browserReturns(result)

    await expect(signInWithProvider({ provider: 'google' })).resolves.toEqual({ kind: 'cancelled' })
  })
})
