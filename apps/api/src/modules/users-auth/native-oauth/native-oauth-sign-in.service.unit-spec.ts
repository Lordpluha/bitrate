import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { UnauthorizedException } from '@nestjs/common'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import type { UserAuthService } from '../user-auth.service'
import type { NativeOAuthCodeService } from './native-oauth-code.service'
import { NativeOAuthSignInService } from './native-oauth-sign-in.service'

const VERIFIER = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'

describe('NativeOAuthSignInService', () => {
  let prisma: PrismaMock
  let codes: { redeem: jest.Mock<NativeOAuthCodeService['redeem']> }
  let auth: { signInVerified: jest.Mock<UserAuthService['signInVerified']> }
  let service: NativeOAuthSignInService

  beforeEach(() => {
    resetPrismaMock()
    prisma = prismaMock
    codes = { redeem: jest.fn<NativeOAuthCodeService['redeem']>() }
    auth = { signInVerified: jest.fn<UserAuthService['signInVerified']>() }
    service = new NativeOAuthSignInService(
      prisma,
      codes as unknown as NativeOAuthCodeService,
      auth as unknown as UserAuthService,
    )
  })

  it('opens the session of the user the code was issued for', async () => {
    codes.redeem.mockResolvedValue('user-1')
    prisma.user.findUnique.mockResolvedValue({
      id: 'user-1',
      username: 'maya',
      twoFactorEnabled: false,
      deletedAt: null,
    } as never)
    auth.signInVerified.mockResolvedValue({ access_token: 'at', refresh_token: 'rt' })

    await expect(service.exchange({ code: 'code', codeVerifier: VERIFIER })).resolves.toEqual({
      access_token: 'at',
      refresh_token: 'rt',
    })
    expect(codes.redeem).toHaveBeenCalledWith({ code: 'code', verifier: VERIFIER })
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      select: { id: true, username: true, twoFactorEnabled: true, deletedAt: true },
    })
    expect(auth.signInVerified).toHaveBeenCalledWith({
      id: 'user-1',
      username: 'maya',
      twoFactorEnabled: false,
    })
  })

  it('keeps 2FA in front of the session', async () => {
    codes.redeem.mockResolvedValue('user-2')
    prisma.user.findUnique.mockResolvedValue({
      id: 'user-2',
      username: 'guarded',
      twoFactorEnabled: true,
      deletedAt: null,
    } as never)
    auth.signInVerified.mockResolvedValue({ requires2fa: true, pendingToken: 'pending' })

    await expect(service.exchange({ code: 'code', codeVerifier: VERIFIER })).resolves.toEqual({
      requires2fa: true,
      pendingToken: 'pending',
    })
  })

  it('refuses a user deleted between the provider and the exchange', async () => {
    codes.redeem.mockResolvedValue('user-3')
    prisma.user.findUnique.mockResolvedValue({
      id: 'user-3',
      username: 'gone',
      twoFactorEnabled: false,
      deletedAt: new Date(),
    } as never)

    await expect(service.exchange({ code: 'code', codeVerifier: VERIFIER })).rejects.toBeInstanceOf(
      UnauthorizedException,
    )
    expect(auth.signInVerified).not.toHaveBeenCalled()
  })

  it('opens nothing when the code store refuses the code', async () => {
    codes.redeem.mockRejectedValue(new UnauthorizedException())

    await expect(service.exchange({ code: 'code', codeVerifier: VERIFIER })).rejects.toBeInstanceOf(
      UnauthorizedException,
    )
    expect(prisma.user.findUnique).not.toHaveBeenCalled()
  })
})
