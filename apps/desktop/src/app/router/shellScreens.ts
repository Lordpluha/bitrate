import { createRoute } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { ActivityScreen } from '@/screens/activity/ActivityScreen'
import { ChartsScreen } from '@/screens/charts/ChartsScreen'
import { FindFriendsScreen } from '@/screens/find-friends/FindFriendsScreen'
import { FriendRequestsScreen } from '@/screens/friend-requests/FriendRequestsScreen'
import { FriendsScreen } from '@/screens/friends/FriendsScreen'
import { HomeScreen } from '@/screens/home/HomeScreen'
import { LibraryScreen } from '@/screens/library/LibraryScreen'
import { LikedSongsScreen } from '@/screens/liked-songs/LikedSongsScreen'
import { ProfileScreen } from '@/screens/profile/ProfileScreen'
import { QueueScreen } from '@/screens/queue/QueueScreen'
import { RecentsScreen } from '@/screens/recents/RecentsScreen'
import { SearchScreen } from '@/screens/search/SearchScreen'
import { LyricsScreen } from '@/screens/lyrics/LyricsScreen'
import { NotificationsScreen } from '@/screens/notifications/NotificationsScreen'
import { SettingsScreen } from '@/screens/settings/SettingsScreen'
import { StatsScreen } from '@/screens/stats/StatsScreen'
import { mainRoute } from './mainRoute'
import { RouteError } from './RouteError'

/** A screen inside the player shell, by its path below `/main`. */
const screen = (path: string, component: () => ReactNode) =>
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
  screen('activity', ActivityScreen),
  screen('notifications', NotificationsScreen),
  screen('stats', StatsScreen),
  screen('profile', ProfileScreen),
  screen('settings', SettingsScreen),
  screen('friends', FriendsScreen),
  screen('friends/requests', FriendRequestsScreen),
  screen('friends/find', FindFriendsScreen),
]
