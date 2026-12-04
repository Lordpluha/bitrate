import type { PrismaService } from '@infra/prisma/prisma.service'
import { ConflictException, UnauthorizedException } from '@nestjs/common'
import { ACCOUNT_DELETION_ERRORS, UNAUTHORIZED_ERRORS } from '../errors'

/** What decides whether a proven sign-in may go on. */
export type DeletableAccount = {
  id: string
  deletedAt: Date | null
  selfDeletedAt: Date | null
}

/**
 * Whether the listener deleted the account themselves. Both instants must match: a staff take-down
 * after an earlier, cancelled self-deletion leaves them different and is never undone by signing in.
 */
export const isSelfDeleted = ({ deletedAt, selfDeletedAt }: Omit<DeletableAccount, 'id'>) =>
  deletedAt !== null && deletedAt.getTime() === selfDeletedAt?.getTime()

type ResolvePendingDeletionInput = {
  prisma: PrismaService
  /** The account whose credentials were just proven. */
  account: DeletableAccount
  /** The listener asked to cancel the deletion. */
  restore: boolean
}

/**
 * Lets an active account through. For one its owner deleted, cancels the deletion when asked to and
 * otherwise answers 409, so the client can offer it.
 */
export async function resolvePendingDeletion({
  prisma,
  account,
  restore,
}: ResolvePendingDeletionInput): Promise<void> {
  if (!account.deletedAt) return
  if (!isSelfDeleted(account)) throw new UnauthorizedException(UNAUTHORIZED_ERRORS.USER_NOT_FOUND)
  if (!restore) throw new ConflictException(ACCOUNT_DELETION_ERRORS.PENDING)

  const { count } = await prisma.user.updateMany({
    where: { id: account.id, deletedAt: account.deletedAt },
    data: { deletedAt: null, selfDeletedAt: null },
  })
  if (count === 0) throw new UnauthorizedException(UNAUTHORIZED_ERRORS.USER_NOT_FOUND)
}
