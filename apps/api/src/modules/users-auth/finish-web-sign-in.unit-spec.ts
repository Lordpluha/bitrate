import { describe, expect, it, jest } from '@jest/globals'
import type { TokenService } from '@modules/tokens/token.service'
import type { Response } from 'express'
import { finishWebSignIn } from './finish-web-sign-in'

const HOST = 'https://users.example.com'

const makeResponse = () =>
  ({ cookie: jest.fn(), redirect: jest.fn() }) as unknown as jest.Mocked<Response>

const makeTokens = () => ({ setAuthCookies: jest.fn() }) as unknown as jest.Mocked<TokenService>

describe('finishWebSignIn', () => {
  it('opens the listener session and goes home', () => {
    const res = makeResponse()
    const tokenService = makeTokens()

    finishWebSignIn({
      res,
      result: { access_token: 'at', refresh_token: 'rt' },
      tokenService,
      userHost: HOST,
    })

    expect(tokenService.setAuthCookies).toHaveBeenCalledWith(res, 'user', 'at', 'rt')
    expect(res.redirect).toHaveBeenCalledWith(HOST)
    expect(res.cookie).not.toHaveBeenCalled()
  })

  it('sends a 2FA account to the code step without a session', () => {
    const res = makeResponse()
    const tokenService = makeTokens()

    finishWebSignIn({
      res,
      result: { requires2fa: true, pendingToken: 'pending' },
      tokenService,
      userHost: HOST,
    })

    expect(res.cookie).toHaveBeenCalledWith('pending_2fa_token', 'pending', expect.anything())
    expect(res.redirect).toHaveBeenCalledWith(`${HOST}/login/2fa`)
    expect(tokenService.setAuthCookies).not.toHaveBeenCalled()
  })
})
