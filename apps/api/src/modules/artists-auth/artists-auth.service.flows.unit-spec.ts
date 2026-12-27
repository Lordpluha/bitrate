import type { MailService } from '@infra/mail/mail.service'
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { buildArtist } from '@modules/artists/__tests__/fixtures/artists.fixtures'
import type { ArtistsPrivateService } from '@modules/artists/artists.private.service'
import type { ArtistsService } from '@modules/artists/artists.service'
import type { TokenService } from '@modules/tokens/token.service'
import { BadRequestException, Logger, UnauthorizedException } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { mockDeep } from 'jest-mock-extended'
import type { ArtistEmailCodeService } from './artist-email-code.service'
import { ArtistsAuthService } from './artists-auth.service'

const REGISTRATION = {
  email: 'new@example.com',
  password: 'pass',
  username: 'newartist',
  acceptLegal: true,
  acceptArtistAgreement: true,
} as const

describe('ArtistsAuthService account flows', () => {
  let service: ArtistsAuthService
  let artists: jest.Mocked<ArtistsService>
  let artistsPrivate: jest.Mocked<ArtistsPrivateService>
  let token: jest.Mocked<TokenService>
  let mail: jest.Mocked<MailService>
  let emailCodes: jest.Mocked<ArtistEmailCodeService>

  beforeEach(() => {
    resetPrismaMock()
    artists = {
      findByEmail: jest.fn(),
      register: jest.fn(),
    } as unknown as jest.Mocked<ArtistsService>
    artistsPrivate = {
      findByEmail: jest.fn(),
      findById: jest.fn(),
    } as unknown as jest.Mocked<ArtistsPrivateService>
    token = {
      generateAccessToken: jest.fn(async () => 'access'),
      generateRefreshToken: jest.fn(async () => 'refresh'),
      getRefreshTokenExpiresAt: jest.fn(() => new Date('2030-01-01T00:00:00.000Z')),
      hashPassword: jest.fn(async (raw: string) => `hashed:${raw}`),
      hashToken: jest.fn((raw: string) => `hash:${raw}`),
    } as unknown as jest.Mocked<TokenService>
    mail = {
      sendArtistPasswordReset: jest.fn(),
      sendArtistEmailVerification: jest.fn(),
      getArtistVerificationDelivery: jest.fn(() => 'email'),
    } as unknown as jest.Mocked<MailService>
    emailCodes = {
      issue: jest.fn(async () => '012345'),
      reserveResend: jest.fn(),
    } as unknown as jest.Mocked<ArtistEmailCodeService>
    service = new ArtistsAuthService(
      artists,
      artistsPrivate,
      mockDeep<JwtService>(),
      prismaMock,
      token,
      mail,
      emailCodes,
    )
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  describe('completeTwoFactorLogin', () => {
    it('issues an artist-audience session once the code is verified', async () => {
      artistsPrivate.findById.mockResolvedValue(buildArtist({ id: 'artist-1' }) as never)

      await expect(service.completeTwoFactorLogin('artist-1')).resolves.toEqual({
        access_token: 'access',
        refresh_token: 'refresh',
      })
      expect(token.generateAccessToken).toHaveBeenCalledWith(
        'artist-1',
        expect.any(String),
        'artist',
      )
      expect(prismaMock.artistSession.create).toHaveBeenCalled()
    })

    it('rejects a pending login whose artist no longer exists', async () => {
      artistsPrivate.findById.mockResolvedValue(null as never)

      await expect(service.completeTwoFactorLogin('artist-1')).rejects.toThrow(
        UnauthorizedException,
      )
    })
  })

  describe('password recovery', () => {
    it('quietly ignores an unknown email', async () => {
      artistsPrivate.findByEmail.mockResolvedValue(null as never)

      await expect(service.forgotPassword('ghost@example.com')).resolves.toBeUndefined()
      expect(mail.sendArtistPasswordReset).not.toHaveBeenCalled()
    })

    it('sets the new password for the reset token’s artist', async () => {
      prismaMock.artistPasswordReset.findUnique.mockResolvedValue({
        artistId: 'artist-1',
        expiresAt: new Date(Date.now() + 60_000),
      } as never)

      await expect(service.resetPassword('raw-token', 'new-pass')).resolves.toBe('artist-1')
      expect(token.hashPassword).toHaveBeenCalledWith('new-pass')
    })
  })

  describe('verifyEmail', () => {
    it('rejects an unknown verification link', async () => {
      prismaMock.artistEmailVerification.findUnique.mockResolvedValue(null)

      await expect(service.verifyEmail('raw-token')).rejects.toThrow(BadRequestException)
    })
  })

  describe('registerArtist', () => {
    beforeEach(() => {
      artists.findByEmail.mockResolvedValue(null as never)
      artists.register.mockResolvedValue(
        buildArtist({ id: 'artist-1', email: 'new@example.com', username: 'newartist' }) as never,
      )
    })

    it('mails a verification code and reports the delivery mode', async () => {
      await expect(service.registerArtist(REGISTRATION)).resolves.toEqual({
        requiresEmailVerification: true,
        delivery: 'email',
      })
      expect(mail.sendArtistEmailVerification).toHaveBeenCalledWith(
        'new@example.com',
        expect.any(String),
        'newartist',
        expect.any(String),
        '012345',
      )
    })

    it('issues no code when delivery becomes unavailable mid-registration', async () => {
      mail.getArtistVerificationDelivery
        .mockReturnValueOnce('email')
        .mockReturnValueOnce('unavailable')

      await expect(service.registerArtist(REGISTRATION)).resolves.toEqual({
        requiresEmailVerification: true,
        delivery: 'unavailable',
      })
      expect(emailCodes.issue).not.toHaveBeenCalled()
      expect(mail.sendArtistEmailVerification).not.toHaveBeenCalled()
    })

    it('logs a failed verification email so the operator can see it', async () => {
      const error = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined)
      mail.sendArtistEmailVerification.mockRejectedValue(new Error('SMTP down'))

      await expect(service.registerArtist(REGISTRATION)).resolves.toEqual({
        requiresEmailVerification: true,
        delivery: 'email',
      })
      expect(error).toHaveBeenCalled()
    })
  })

  describe('resendEmailVerification', () => {
    it('re-sends a code to an unverified artist', async () => {
      artistsPrivate.findByEmail.mockResolvedValue(
        buildArtist({ id: 'artist-1', email: 'a@example.com', emailVerifiedAt: null }) as never,
      )

      await expect(service.resendEmailVerification('a@example.com')).resolves.toEqual({
        delivery: 'email',
      })
      expect(emailCodes.reserveResend).toHaveBeenCalledWith('a@example.com')
      expect(mail.sendArtistEmailVerification).toHaveBeenCalledWith(
        'a@example.com',
        expect.any(String),
        expect.any(String),
        expect.any(String),
        '012345',
      )
    })

    it('spends no resend allowance while delivery is unavailable', async () => {
      mail.getArtistVerificationDelivery.mockReturnValue('unavailable')

      await service.resendEmailVerification('a@example.com')

      expect(emailCodes.reserveResend).not.toHaveBeenCalled()
    })
  })
})
