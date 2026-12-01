import { createRoute } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { ChartsScreen } from '@/screens/charts/ChartsScreen'
import { HomeScreen } from '@/screens/home/HomeScreen'
import { LibraryScreen } from '@/screens/library/LibraryScreen'
import { LikedSongsScreen } from '@/screens/liked-songs/LikedSongsScreen'
import { QueueScreen } from '@/screens/queue/QueueScreen'
import { RecentsScreen } from '@/screens/recents/RecentsScreen'
import { SearchScreen } from '@/screens/search/SearchScreen'
import { LyricsScreen } from '@/screens/lyrics/LyricsScreen'
import { NotificationsScreen } from '@/screens/notifications/NotificationsScreen'
import { PendingScreen } from '@/screens/pending/PendingScreen'
import { mainRoute } from './mainRoute'
import { RouteError } from './RouteError'

/** A screen inside the player shell, by its path below `/main`. */
const screen = (path: string, component: () => ReactNode = PendingScreen) =>
  createRoute({ getParentRoute: () => mainRoute, path, component, errorComponent: RouteError })

/** Every screen of the player shell. Paths mirror `ROUTES`; params are read by each screen. */
export const shellScreens = [
  screen('/', HomeScreen),
  screen('search', SearchScreen),
  screen('library', LibraryScreen),
  screen('liked-songs', LikedSongsScreen),
  screen('queue', QueueScreen),
  screen('recents', RecentsScreen),
  screen('charts', ChartsScreen),
  screen('lyrics', LyricsScreen),
  screen('activity'),
  screen('notifications', NotificationsScreen),
  screen('stats'),
  screen('profile'),
  screen('settings'),
  screen('friends'),
  screen('friends/requests'),
  screen('friends/find'),
]
