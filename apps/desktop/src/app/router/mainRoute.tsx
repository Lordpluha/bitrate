import { createRoute } from '@tanstack/react-router'
import { AppShell } from '@/widgets/shell/AppShell'
import { requireSession } from './requireSession'
import { rootRoute } from './rootRoute'

/**
 * The signed-in part of the app, inside the player shell. Visitors without a confirmed session
 * never reach it: the guard sends them to login before anything renders.
 */
export const mainRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/main',
  beforeLoad: requireSession,
  component: AppShell,
})
