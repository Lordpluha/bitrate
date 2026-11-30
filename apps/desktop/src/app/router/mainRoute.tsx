import { createRoute, Outlet } from '@tanstack/react-router'
import { requireSession } from './requireSession'
import { rootRoute } from './rootRoute'

/**
 * The signed-in part of the app. Visitors without a confirmed session never reach it; the
 * guard sends them to login before anything renders.
 */
export const mainRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/main',
  beforeLoad: requireSession,
  component: Outlet,
})
