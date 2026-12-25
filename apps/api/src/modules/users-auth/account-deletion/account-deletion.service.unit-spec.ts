import { beforeEach, describe, expect, it } from '@jest/globals'
import type { TokenService } from '@modules/tokens/token.service'
import type { PlaybackSessionService } from '@modules/tracks/playback'
import { type PrismaMock, prismaMock, resetPrismaMock } from '@test/mocks'
import { mockDeep, mockReset } from 'jest-mock-extended'
import { ACCOUNT_DELETION_ERRORS } from '../errors'
import { AccountDeletionService } from './account-deletion.service'

const USER = 'user-1'

describe('AccountDeletionService', () => {
  let prisma: PrismaMock
  const token = mockDeep<TokenService>()
  const playback = mockDeep<PlaybackSessionService>()
  let service: AccountDeletionService

  const account = (password: string | null) =>
    prisma.user.findUniqueOrThrow.mockResolvedValue({ password, username: 'vlad' } as never)

  beforeEach(() => {
    resetPrismaMock()
    mockReset(token)
    mockReset(playback)
    prisma = prismaMock
    service = new AccountDeletionService(prisma, token, playback)
  })

  it('deactivates the account and signs it out everywhere once the password is right', async () => {
    account('hash')
    token.verifyPassword.mockResolvedValue(true)

    await service.request(USER, { password: 'secret' })

    const data = prisma.user.updateMany.mock.calls[0]?.[0].data
    expect(data?.deletedAt).toBeInstanceOf(Date)
    expect(data?.selfDeletedAt).toEqual(data?.deletedAt)
    expect(prisma.userSession.deleteMany).toHaveBeenCalledWith({ where: { userId: USER } })
    expect(playback.revokeUser).toHaveBeenCalledWith(USER)
  })

  it('checks the given password against the stored hash of that account only', async () => {
    account('hash')
    token.verifyPassword.mockResolvedValue(true)

    await service.request(USER, { password: 'secret' })

    expect(prisma.user.findUniqueOrThrow).toHaveBeenCalledWith({
      where: { id: USER },
      select: { password: true, username: true },
    })
    expect(token.verifyPassword).toHaveBeenCalledWith('secret', 'hash')
  })

  it('deactivates only that account, and only while it is still active', async () => {
    account(null)

    await service.request(USER, { username: 'vlad' })

    expect(prisma.user.updateMany.mock.calls[0]?.[0].where).toEqual({ id: USER, deletedAt: null })
  })

  it.each([
    ['a wrong password', { password: 'nope' }],
    ['no password', {}],
    ['only the username', { username: 'vlad' }],
  ])('refuses %s on an account that has a password', async (_label, dto) => {
    account('hash')
    token.verifyPassword.mockResolvedValue(false)

    await expect(service.request(USER, dto)).rejects.toThrow(ACCOUNT_DELETION_ERRORS.NOT_CONFIRMED)
    expect(prisma.user.updateMany).not.toHaveBeenCalled()
  })

  it('lets an account without a password confirm with its username', async () => {
    account(null)

    await service.request(USER, { username: 'vlad' })
    expect(prisma.user.updateMany).toHaveBeenCalledTimes(1)

    await expect(service.request(USER, { username: 'someone' })).rejects.toThrow(
      ACCOUNT_DELETION_ERRORS.NOT_CONFIRMED,
    )
  })
})
