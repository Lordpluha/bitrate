import { SUPPORT_CONTACT_MESSAGES_PER_MINUTE } from '../chat/support-limits.js'
import type { PrismaService } from '../prisma/prisma.service.js'

/** `notify` is the first message over the limit: it gets one notice, the rest are dropped. */
type ContactRate = 'allow' | 'notify' | 'drop'

const WINDOW_MS = 60_000

/** A fixed one-minute window per messenger contact (#567 abuse and cost limits). */
export async function checkContactRate(
  prisma: Pick<PrismaService, 'contactRate'>,
  channel: string,
  contactId: string,
  now = Date.now(),
): Promise<ContactRate> {
  const window = Math.floor(now / WINDOW_MS)
  const key = `${channel}:${contactId}:${window}`
  const { count } = await prisma.contactRate.upsert({
    where: { key },
    create: { key, expiresAt: new Date((window + 1) * WINDOW_MS) },
    update: { count: { increment: 1 } },
  })
  if (count <= SUPPORT_CONTACT_MESSAGES_PER_MINUTE) return 'allow'
  return count === SUPPORT_CONTACT_MESSAGES_PER_MINUTE + 1 ? 'notify' : 'drop'
}
