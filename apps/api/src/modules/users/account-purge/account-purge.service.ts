import { PrismaService } from '@infra/prisma/prisma.service'
import { removePublicImage } from '@infra/storage/public-images'
import { STORAGE_SERVICE } from '@infra/storage/storage.constants'
import type { StorageService } from '@infra/storage/storage.types'
import { NotificationsProducer } from '@modules/notifications'
import { PlaybackSessionService } from '@modules/tracks/playback'
import { Inject, Injectable } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { AVATAR_FOLDER, storedAvatarName } from '../avatar-path'

/** Input for {@link AccountPurgeService.purge}. */
type PurgeAccountInput = {
  userId: string
  /** What must still hold when the row is locked, so a restore that won the race is respected. */
  where?: Prisma.UserWhereInput
  /** Further work in the same transaction, such as the operator's audit row. */
  within?: (tx: Prisma.TransactionClient) => Promise<void>
}

/**
 * Permanently deletes a listener account. The database cascades remove everything that belongs to
 * it; reports, audit rows and acceptance records stay without their link to the person.
 */
@Injectable()
export class AccountPurgeService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(STORAGE_SERVICE) private readonly storage: StorageService,
    private readonly playbackSessions: PlaybackSessionService,
    private readonly notifications: NotificationsProducer,
  ) {}

  /** @returns false when the account is gone or no longer matches `where`. */
  async purge({ userId, where = {}, within }: PurgeAccountInput): Promise<boolean> {
    const account = await this.prisma.user.findFirst({
      where: { ...where, id: userId },
      select: { avatar: true },
    })
    if (!account) return false

    const purged = await this.prisma.$transaction(async (tx) => {
      const now = new Date()
      /* The guarded write locks the row: a concurrent restore either finished or has to wait. */
      const { count } = await tx.user.updateMany({
        where: { ...where, id: userId },
        data: { updatedAt: now },
      })
      if (count === 0) return false
      await tx.legalAcceptance.updateMany({
        where: { userId },
        data: { formerUserId: userId, accountDeletedAt: now },
      })
      await within?.(tx)
      await tx.user.delete({ where: { id: userId } })
      await this.notifications.userPurged(tx, { userId })
      return true
    })
    if (!purged) return false

    await this.playbackSessions.revokeUser(userId)
    await removePublicImage(this.storage, AVATAR_FOLDER, storedAvatarName(account.avatar))
    return true
  }
}
