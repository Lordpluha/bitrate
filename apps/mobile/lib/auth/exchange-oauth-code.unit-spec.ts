import { api } from '@/lib/api/client'

import { exchangeOAuthCode } from './exchange-oauth-code'

jest.mock('@/lib/api/client', () => ({ api: { POST: jest.fn() } }))

const answer = (data: unknown, status = 200) =>
  jest.mocked(api.POST).mockResolvedValue({
    data,
    response: new Response(null, { status }),
  } as never)

describe('exchangeOAuthCode', () => {
  it('posts the code with the verifier to the exchange', async () => {
    answer(undefined)

    await exchangeOAuthCode({ code: 'one-time', codeVerifier: 'the-verifier' })

    expect(api.POST).toHaveBeenCalledWith('/api/v1/auth/oauth/exchange', {
      body: { code: 'one-time', codeVerifier: 'the-verifier' },
    })
  })

  it('is signed in when the API answers without a body', async () => {
    answer(undefined)

    await expect(exchangeOAuthCode({ code: 'c', codeVerifier: 'v' })).resolves.toEqual({
      kind: 'signed-in',
    })
  })

  it('asks for the second factor when the API says so', async () => {
    answer({ requires2fa: true })

    await expect(exchangeOAuthCode({ code: 'c', codeVerifier: 'v' })).resolves.toEqual({
      kind: 'two-factor',
    })
  })

  it('fails on a refused code', async () => {
    answer({ message: 'errors.auth.invalid_oauth_code' }, 401)

    await expect(exchangeOAuthCode({ code: 'c', codeVerifier: 'v' })).rejects.toThrow()
  })
})
