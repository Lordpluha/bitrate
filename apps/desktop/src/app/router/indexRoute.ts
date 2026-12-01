import { createRoute, redirect } from '@tanstack/react-router'
import { ROUTES } from '@/shared/config/routes'
import { rootRoute } from './rootRoute'

/** The window opens on `/`: straight into the player (or login, via the shell's guard). */
export const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  beforeLoad: () => {
    throw redirect({ href: ROUTES.home, replace: true })
  },
})
