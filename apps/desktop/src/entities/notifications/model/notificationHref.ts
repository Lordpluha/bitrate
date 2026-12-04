import { ROUTES } from '@/shared/config/routes'
import type { Notification } from '../api/notificationsQuery'

const text = (value: unknown) => (typeof value === 'string' && value ? value : null)

/**
 * Where pressing a notification leads: the requests screen, the released album, or the
 * profile of whoever acted. `null` when the payload names nothing to open.
 */
export const notificationHref = ({ type, payload }: Notification): string | null => {
  if (type === 'FRIEND_REQUEST') return ROUTES.friendRequests
  const albumId = text(payload?.albumId)
  if (albumId) return ROUTES.album(albumId)
  const actor = text(payload?.actorUsername)
  return actor ? ROUTES.user(actor) : null
}
