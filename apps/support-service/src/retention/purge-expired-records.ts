import type { PrismaService } from '../prisma/prisma.service.js'

/** Telegram repeats an update for at most a day. */
const HANDLED_UPDATES_MS = 2 * 86_400_000

/** Deletes the short-lived rows that have served their purpose. */
export async function purgeExpiredRecords(
  prisma: Pick<PrismaService, 'lease' | 'contactRate' | 'handledTelegramUpdate'>,
  now: Date = new Date(),
): Promise<void> {
  const expired = { where: { expiresAt: { lte: now } } }
  await prisma.lease.deleteMany(expired)
  await prisma.contactRate.deleteMany(expired)
  await prisma.handledTelegramUpdate.deleteMany({
    where: { createdAt: { lt: new Date(now.getTime() - HANDLED_UPDATES_MS) } },
  })
}
