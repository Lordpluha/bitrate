import type { AppConfig } from '@common/config'
import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { BadRequestException, UnauthorizedException } from '@nestjs/common'
import type { ConfigService } from '@nestjs/config'
import type { JwtService } from '@nestjs/jwt'
import { prismaMock } from '@test/mocks'
import { mockDeep } from 'jest-mock-extended'
import { TwoFactorCore, type TwoFactorState, type TwoFactorUpdate } from './two-factor.core'

interface OtpUriInput {
  label: string
  issuer: string
  secret: string
}

interface OtpVerifyInput {
  token?: string
  secret?: string
}

const VALID_CODE = '123456'
const SECRET = 'SECRET'
const JWT_SECRET = 'jwt-secret'

/** A TOTP stand-in that only accepts the right code for the right secret. */
jest.mock('otplib', () => ({
  generateSecret: () => 'SECRET',
  generateURI: ({ label, issuer, secret }: OtpUriInput) =>
    `otpauth://totp/${issuer}:${label}?secret=${secret}`,
  verify: async ({ token, secret }: OtpVerifyInput) => ({
    valid: token === '123456' && secret === 'SECRET',
  }),
}))

jest.mock('qrcode', () => ({
  toDataURL: async (text: string) => `qr:${text}`,
}))

class TestTwoFactor extends TwoFactorCore {
  state: TwoFactorState = {
    id: 'acc-1',
    email: 'ana@example.com',
    twoFactorSecret: SECRET,
    twoFactorEnabled: true,
  }
  readonly saved = jest.fn<(accountId: string, data: TwoFactorUpdate) => Promise<unknown>>()

  protected findState() {
    return Promise.resolve(this.state)
  }

  protected findStateForLogin() {
    return Promise.resolve(this.state)
  }

  protected saveState(accountId: string, data: TwoFactorUpdate) {
    return this.saved(accountId, data)
  }
}

describe('TwoFactorCore', () => {
  let core: TestTwoFactor

  beforeEach(() => {
    const jwt = mockDeep<JwtService>()
    jwt.verifyAsync.mockImplementation((_token, options) =>
      options?.secret === JWT_SECRET
        ? Promise.resolve({ sub: 'acc-1', twofa: true } as never)
        : Promise.reject(new Error('invalid signature')),
    )
    const config = {
      getOrThrow: () => JWT_SECRET,
    } as unknown as ConfigService<AppConfig>
    core = new TestTwoFactor(prismaMock, jwt, config)
    core.saved.mockResolvedValue(undefined)
  })

  it('encodes the account email, issuer and new secret in the enrolment QR code', async () => {
    core.state = { ...core.state, twoFactorEnabled: false, twoFactorSecret: null }

    await expect(core.setupTwoFactor('acc-1')).resolves.toEqual({
      qrCodeDataUrl: 'qr:otpauth://totp/Bitrate:ana@example.com?secret=SECRET',
      manualCode: SECRET,
    })
    expect(core.saved).toHaveBeenCalledWith('acc-1', {
      twoFactorSecret: SECRET,
      twoFactorEnabled: false,
    })
  })

  it('enables 2FA when the code matches the pending secret', async () => {
    core.state = { ...core.state, twoFactorEnabled: false }

    await core.enableTwoFactor('acc-1', VALID_CODE)

    expect(core.saved).toHaveBeenCalledWith('acc-1', { twoFactorEnabled: true })
  })

  it('disables 2FA when the code matches the enrolled secret', async () => {
    await core.disableTwoFactor('acc-1', VALID_CODE)

    expect(core.saved).toHaveBeenCalledWith('acc-1', {
      twoFactorEnabled: false,
      twoFactorSecret: null,
    })
  })

  it('rejects a wrong code when disabling', async () => {
    await expect(core.disableTwoFactor('acc-1', '000000')).rejects.toThrow(UnauthorizedException)
    expect(core.saved).not.toHaveBeenCalled()
  })

  it.each([
    ['a pending secret that was never enabled', { twoFactorEnabled: false }],
    ['an enabled flag without a secret', { twoFactorSecret: null }],
  ])('refuses to disable 2FA for %s', async (_label, partial) => {
    core.state = { ...core.state, ...partial }

    await expect(core.disableTwoFactor('acc-1', VALID_CODE)).rejects.toThrow(BadRequestException)
    expect(core.saved).not.toHaveBeenCalled()
  })

  it('accepts a login code signed with the configured JWT secret', async () => {
    await expect(core.verifyLoginCode('pending', VALID_CODE)).resolves.toBe(core.state)
  })

  it('rejects a wrong login code', async () => {
    await expect(core.verifyLoginCode('pending', '000000')).rejects.toThrow('Invalid 2FA code')
  })

  it.each([
    ['a pending secret that was never enabled', { twoFactorEnabled: false }],
    ['an enabled flag without a secret', { twoFactorSecret: null }],
  ])('refuses a login code for %s', async (_label, partial) => {
    core.state = { ...core.state, ...partial }

    await expect(core.verifyLoginCode('pending', VALID_CODE)).rejects.toThrow(BadRequestException)
  })
})
