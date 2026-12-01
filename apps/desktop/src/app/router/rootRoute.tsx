import { createRootRoute, Outlet } from '@tanstack/react-router'
import { NotFoundScreen } from '@/screens/not-found/NotFoundScreen'
import { RouteError } from './RouteError'

/** The window's root: every screen renders inside it; unknown paths get the 404 screen. */
export const rootRoute = createRootRoute({
  component: Outlet,
  errorComponent: RouteError,
  notFoundComponent: NotFoundScreen,
})
