import { useEffect } from 'react'
import { sessionQuery } from '@/entities/session/api/sessionQuery'
import { onSessionExpired } from '@/shared/api/sessionExpiry'
import { queryClient } from '@/shared/api/queryClient'
import { ROUTES } from '@/shared/config/routes'
import { router } from '../router/router'

/**
 * When the API reports the session gone mid-use, forget the listener and show login — a
 * client-side navigation, so the window does not reload and lose the playback state.
 */
export const useSessionExpiryRedirect = () => {
  useEffect(
    () =>
      onSessionExpired(() => {
        queryClient.setQueryData(sessionQuery.queryKey, null)
        if (!router.state.location.pathname.startsWith('/auth/')) {
          void router.navigate({ href: ROUTES.login, replace: true })
        }
      }),
    [],
  )
}
