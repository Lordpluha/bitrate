import { redirect } from '@tanstack/react-router'
import { sessionQuery } from '@/entities/session/api/sessionQuery'
import { queryClient } from '@/shared/api/queryClient'
import { ROUTES } from '@/shared/config/routes'

/**
 * Guard for the player shell. A cached listener passes at once; otherwise the session is
 * checked fresh, so a `null` cached before signing in never bounces someone who just logged
 * in. It fails closed: no confirmed session — including an unreachable API — means login.
 */
export const requireSession = async () => {
  if (queryClient.getQueryData(sessionQuery.queryKey)) return

  const user = await queryClient.fetchQuery({ ...sessionQuery, staleTime: 0 }).catch(() => null)

  if (!user) throw redirect({ href: ROUTES.login, replace: true })
}
