import { createRoute } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { LoginScreen } from '@/screens/auth/LoginScreen'
import { PendingScreen } from '@/screens/pending/PendingScreen'
import { RouteError } from './RouteError'
import { rootRoute } from './rootRoute'

/** A full-window screen outside the shell: signing in, recovery, legal pages. */
const screen = (path: string, component: () => ReactNode = PendingScreen) =>
  createRoute({ getParentRoute: () => rootRoute, path, component, errorComponent: RouteError })

export const authScreens = [
  screen('/auth/login', LoginScreen),
  screen('/auth/login/2fa'),
  screen('/auth/registration'),
  screen('/auth/forgot-password'),
  screen('/auth/reset-password'),
  screen('/auth/verify-email'),
  screen('/legal/$slug'),
]
