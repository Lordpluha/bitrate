import type { MailService } from '@infra/mail/mail.service'
import { beforeEach, describe, expect, it } from '@jest/globals'
import { BadRequestException } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { type DeepMockProxy, mockDeep } from 'jest-mock-extended'
import type { TokenService } from '../tokens/token.service'
import type { PlaybackSessionService } from '../tracks/playback/playback-session.service'
import { buildUser } from '../users/__tests__/fixtures/users.fixtures'
import type { UsersPrivateService } from '../users/users.private.service'
import type { UsersService } from '../users/users.service'
import type { RegistrationDto } from './dtos'
import { UserAuthService } from './user-auth.service'

const REGISTRATION: RegistrationDto = {
  email: 'new@example.com',
  password: 'password123',
  username: 'new-user',
  acceptLegal: true,
}

describe('UserAuthService email verification', () => {
  let service: UserAuthService
  let users: DeepMockProxy<UsersService>
  let usersPrivate: DeepMockProxy<UsersPrivateService>
  let mail: DeepMockProxy<MailService>

  beforeEach(() => {
    resetPrismaMock()
    users = mockDeep<UsersService>()
    usersPrivate = mockDeep<UsersPrivateService>()
    mail = mockDeep<MailService>()
    const token = mockDeep<TokenService>()
    token.hashToken.mockImplementation((value) => `hashed-${value}`)
    service = new UserAuthService(
      users,
      usersPrivate,
      mockDeep<JwtService>(),
      prismaMock,
      token,
      mail,
      mockDeep<PlaybackSessionService>(),
    )
  })

  describe('registerUser', () => {
    beforeEach(() => {
      users.getByEmail.mockResolvedValue(null)
      users.create.mockResolvedValue(
        buildUser({ id: 'user-5', email: 'new@example.com', username: 'new-user' }),
      )
    })

    it('tells the client the new account must verify its email', async () => {
      await expect(service.registerUser(REGISTRATION)).resolves.toEqual({
        requiresEmailVerification: true,
      })
    })

    it('mails a verification link in the language of the request', async () => {
      await service.registerUser(REGISTRATION, 'uk-UA,en;q=0.8')

      expect(users.create).toHaveBeenCalledWith(expect.objectContaining({ locale: 'uk' }))
      expect(mail.sendEmailVerification).toHaveBeenCalledWith(
        'new@example.com',
        expect.stringMatching(/^[0-9a-f]{64}$/),
        'new-user',
        'uk',
      )
      expect(prismaMock.userEmailVerification.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ userId: 'user-5' }),
      })
    })
  })

  it('rejects an unknown verification token', async () => {
    prismaMock.userEmailVerification.findUnique.mockResolvedValue(null)

    await expect(service.verifyEmail('raw')).rejects.toThrow(BadRequestException)
  })

  describe('resendEmailVerification', () => {
    it('mails a new link in the stored locale to an unverified account', async () => {
      usersPrivate.getByEmail.mockResolvedValue(
        buildUser({
          id: 'user-6',
          email: 'late@example.com',
          username: 'late',
          locale: 'uk',
          emailVerifiedAt: null,
        }),
      )

      await service.resendEmailVerification('late@example.com')

      expect(usersPrivate.getByEmail).toHaveBeenCalledWith('late@example.com')
      expect(mail.sendEmailVerification).toHaveBeenCalledWith(
        'late@example.com',
        expect.any(String),
        'late',
        'uk',
      )
    })

    it('stays silent for an unknown email', async () => {
      usersPrivate.getByEmail.mockResolvedValue(null)

      await expect(service.resendEmailVerification('nobody@example.com')).resolves.toBeUndefined()
      expect(mail.sendEmailVerification).not.toHaveBeenCalled()
    })

    it('sends nothing to an account that already verified its email', async () => {
      usersPrivate.getByEmail.mockResolvedValue(buildUser({ emailVerifiedAt: new Date() }))

      await service.resendEmailVerification('done@example.com')

      expect(mail.sendEmailVerification).not.toHaveBeenCalled()
      expect(prismaMock.userEmailVerification.create).not.toHaveBeenCalled()
    })
  })
})
