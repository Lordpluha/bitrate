import { createRoute } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { PendingScreen } from '@/screens/pending/PendingScreen'
import { mainRoute } from './mainRoute'
import { RouteError } from './RouteError'

/** A screen inside the player shell, by its path below `/main`. */
const screen = (path: string, component: () => ReactNode = PendingScreen) =>
  createRoute({ getParentRoute: () => mainRoute, path, component, errorComponent: RouteError })

/** Every screen of the player shell. Paths mirror `ROUTES`; params are read by each screen. */
export const shellScreens = [
  screen('/'),
  screen('search'),
  screen('library'),
  screen('liked-songs'),
  screen('queue'),
  screen('recents'),
  screen('charts'),
  screen('lyrics'),
  screen('activity'),
  screen('notifications'),
  screen('stats'),
  screen('profile'),
  screen('settings'),
  screen('friends'),
  screen('friends/requests'),
  screen('friends/find'),
  screen('album/$id'),
  screen('artist/$username'),
  screen('playlist/$id'),
  screen('user/$username'),
]
