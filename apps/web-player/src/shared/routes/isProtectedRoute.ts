import { ROUTES } from './routes'

/** Whether a path belongs to the player, the only part of the app that needs a session. */
export const isProtectedRoute = (pathname: string) =>
  pathname === ROUTES.main || pathname.startsWith(`${ROUTES.main}/`)
