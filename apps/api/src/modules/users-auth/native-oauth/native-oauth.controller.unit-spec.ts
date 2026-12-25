import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import type { TokenService } from '@modules/tokens/token.service'
import type { Response } from 'express'
import { NativeOAuthExchangeSchema } from '../dtos'
import { NativeOAuthController } from './native-oauth.controller'
import type { NativeOAuthSignInService } from './native-oauth-sign-in.service'

const VERIFIER = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'
const CODE = 'Zm9vYmFyYmF6cXV4cXV1eGNvcmdlZ3JhdWx0Z2FycGx5'

const makeResponse = () => ({ cookie: jest.fn(), clearCookie: jest.fn() }) as unknown as Response

describe('NativeOAuthController', () => {
  let signIn: jest.Mocked<NativeOAuthSignInService>
  let tokens: jest.Mocked<TokenService>
  let controller: NativeOAuthController

  beforeEach(() => {
    signIn = { exchange: jest.fn() } as unknown as jest.Mocked<NativeOAuthSignInService>
    tokens = { setAuthCookies: jest.fn() } as unknown as jest.Mocked<TokenService>
    controller = new NativeOAuthController(signIn, tokens)
  })

  it('sets the session cookies on the app response, as a password login does', async () => {
    signIn.exchange.mockResolvedValue({ access_token: 'at', refresh_token: 'rt' })
    const res = makeResponse()

    await expect(
      controller.exchange({ code: CODE, codeVerifier: VERIFIER }, res),
    ).resolves.toBeUndefined()
    expect(signIn.exchange).toHaveBeenCalledWith({ code: CODE, codeVerifier: VERIFIER })
    expect(tokens.setAuthCookies).toHaveBeenCalledWith(res, 'user', 'at', 'rt')
  })

  it('starts the 2FA step instead when the account has it on', async () => {
    signIn.exchange.mockResolvedValue({ requires2fa: true, pendingToken: 'pending' })
    const res = makeResponse()

    await expect(controller.exchange({ code: CODE, codeVerifier: VERIFIER }, res)).resolves.toEqual(
      { requires2fa: true },
    )
    expect(res.cookie).toHaveBeenCalledWith('pending_2fa_token', 'pending', expect.anything())
    expect(tokens.setAuthCookies).not.toHaveBeenCalled()
  })

  describe('body', () => {
    it('accepts a code and an RFC 7636 verifier', () => {
      expect(
        NativeOAuthExchangeSchema.safeParse({ code: CODE, codeVerifier: VERIFIER }).success,
      ).toBe(true)
    })

    it.each([
      ['a missing verifier', { code: CODE }],
      ['a short verifier', { code: CODE, codeVerifier: 'short' }],
      ['an empty code', { code: '', codeVerifier: VERIFIER }],
      ['an oversized code', { code: 'a'.repeat(129), codeVerifier: VERIFIER }],
    ])('refuses %s', (_label, body) => {
      expect(NativeOAuthExchangeSchema.safeParse(body).success).toBe(false)
    })
  })
})
