import type { MailService } from '@infra/mail/mail.service'
import { beforeEach, describe, expect, it } from '@jest/globals'
import type { TokenService } from '@modules/tokens/token.service'
import type { PlaybackSessionService } from '@modules/tracks/playback'
import { buildUser } from '@modules/users/__tests__/fixtures/users.fixtures'
import type { UsersPrivateService } from '@modules/users/users.private.service'
import type { UsersService } from '@modules/users/users.service'
import { ConflictException, UnauthorizedException } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import { prismaMock, resetPrismaMock } from '@test/mocks'
import { mockDeep, mockReset } from 'jest-mock-extended'
import { UserAuthService } from '../user-auth.service'

const deletedAt = new Date('2026-12-01T10:00:00.000Z')

describe('password login of an account its owner deleted', () => {
  const usersPrivate = mockDeep<UsersPrivateService>()
  const token = mockDeep<TokenService>()
  let service: UserAuthService

  beforeEach(() => {
    resetPrismaMock()
    mockReset(usersPrivate)
    mockReset(token)
    usersPrivate.getByEmail.mockResolvedValue(null)
    usersPrivate.getSelfDeletedByEmail.mockResolvedValue(
      buildUser({ emailVerifiedAt: deletedAt, deletedAt, selfDeletedAt: deletedAt }),
    )
    prismaMock.user.updateMany.mockResolvedValue({ count: 1 })
    prismaMock.user.updateManyAndReturn.mockResolvedValue([])
    service = new UserAuthService(
      mockDeep<UsersService>(),
      usersPrivate,
      mockDeep<JwtService>(),
      prismaMock,
      token,
      mockDeep<MailService>(),
      mockDeep<PlaybackSessionService>(),
    )
  })

  it('opens no session until the listener cancels the deletion', async () => {
    token.verifyPassword.mockResolvedValue(true)

    await expect(service.loginUser('a@example.com', 'secret')).rejects.toThrow(ConflictException)
    expect(prismaMock.userSession.create).not.toHaveBeenCalled()

    await service.loginUser('a@example.com', 'secret', true)
    expect(prismaMock.userSession.create).toHaveBeenCalledTimes(1)
  })

  it('reveals and restores nothing on a wrong password, and counts the attempt', async () => {
    token.verifyPassword.mockResolvedValue(false)

    await expect(service.loginUser('a@example.com', 'nope', true)).rejects.toThrow(
      UnauthorizedException,
    )
    expect(prismaMock.user.updateMany).not.toHaveBeenCalled()
    expect(prismaMock.user.updateManyAndReturn).toHaveBeenCalledTimes(1)
  })
})
