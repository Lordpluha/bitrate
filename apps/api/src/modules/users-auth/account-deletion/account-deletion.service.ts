import { PrismaService } from '@infra/prisma/prisma.service'
import { TokenService } from '@modules/tokens/token.service'
import { PlaybackSessionService } from '@modules/tracks/playback'
import { BadRequestException, Injectable } from '@nestjs/common'
import { ACCOUNT_DELETION_ERRORS } from '../errors'
import type { DeleteAccountDto } from './delete-account.dto'

/** A listener deleting their own account (docs/specs/account-deletion.md). */
@Injectable()
export class AccountDeletionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly token: TokenService,
    private readonly playbackSessions: PlaybackSessionService,
  ) {}

  /**
   * Deactivates the account and signs it out everywhere; the scheduled purge deletes it for good.
   * Asks for the password again, so a borrowed session cannot do this. An account that only signs in
   * with a provider has none and confirms with its username instead.
   */
  async request(userId: string, { password, username }: DeleteAccountDto): Promise<void> {
    const account = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { password: true, username: true },
    })
    const confirmed = account.password
      ? !!password && (await this.token.verifyPassword(password, account.password))
      : username === account.username
    /* 400, not 401: the session is fine, and clients answer a 401 by signing the user out. */
    if (!confirmed) throw new BadRequestException(ACCOUNT_DELETION_ERRORS.NOT_CONFIRMED)

    const now = new Date()
    await this.prisma.$transaction([
      this.prisma.user.updateMany({
        where: { id: userId, deletedAt: null },
        data: { deletedAt: now, selfDeletedAt: now },
      }),
      this.prisma.userSession.deleteMany({ where: { userId } }),
    ])
    await this.playbackSessions.revokeUser(userId)
  }
}
