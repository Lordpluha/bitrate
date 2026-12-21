import type { AnyRoute } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { ActivityScreen } from '@/screens/activity/ActivityScreen'
import { AlbumScreen } from '@/screens/album/AlbumScreen'
import { ArtistScreen } from '@/screens/artist/ArtistScreen'
import { ForgotPasswordScreen } from '@/screens/auth/ForgotPasswordScreen'
import { LoginScreen } from '@/screens/auth/LoginScreen'
import { RegistrationScreen } from '@/screens/auth/RegistrationScreen'
import { ResetPasswordScreen } from '@/screens/auth/ResetPasswordScreen'
import { TwoFactorScreen } from '@/screens/auth/TwoFactorScreen'
import { VerifyEmailScreen } from '@/screens/auth/VerifyEmailScreen'
import { ChartsScreen } from '@/screens/charts/ChartsScreen'
import { FindFriendsScreen } from '@/screens/find-friends/FindFriendsScreen'
import { FriendRequestsScreen } from '@/screens/friend-requests/FriendRequestsScreen'
import { FriendsScreen } from '@/screens/friends/FriendsScreen'
import { HomeScreen } from '@/screens/home/HomeScreen'
import { LibraryScreen } from '@/screens/library/LibraryScreen'
import { LikedSongsScreen } from '@/screens/liked-songs/LikedSongsScreen'
import { LyricsScreen } from '@/screens/lyrics/LyricsScreen'
import { NotificationsScreen } from '@/screens/notifications/NotificationsScreen'
import { PlaylistScreen } from '@/screens/playlist/PlaylistScreen'
import { ProfileScreen } from '@/screens/profile/ProfileScreen'
import { QueueScreen } from '@/screens/queue/QueueScreen'
import { RecentsScreen } from '@/screens/recents/RecentsScreen'
import { SearchScreen } from '@/screens/search/SearchScreen'
import { SettingsScreen } from '@/screens/settings/SettingsScreen'
import { StatsScreen } from '@/screens/stats/StatsScreen'
import { UserScreen } from '@/screens/user/UserScreen'
import { ROUTES } from '@/shared/config/routes'
import { indexRoute } from './indexRoute'
import { mainRoute } from './mainRoute'
import { RouteError } from './RouteError'
import { rootRoute } from './rootRoute'
import { router } from './router'

/* Screens are stand-ins: the table below checks which one each address renders. */
vi.mock('@/screens/activity/ActivityScreen', () => ({ ActivityScreen: () => null }))
vi.mock('@/screens/album/AlbumScreen', () => ({ AlbumScreen: () => null }))
vi.mock('@/screens/artist/ArtistScreen', () => ({ ArtistScreen: () => null }))
vi.mock('@/screens/auth/ForgotPasswordScreen', () => ({ ForgotPasswordScreen: () => null }))
vi.mock('@/screens/auth/LoginScreen', () => ({ LoginScreen: () => null }))
vi.mock('@/screens/auth/RegistrationScreen', () => ({ RegistrationScreen: () => null }))
vi.mock('@/screens/auth/ResetPasswordScreen', () => ({ ResetPasswordScreen: () => null }))
vi.mock('@/screens/auth/TwoFactorScreen', () => ({ TwoFactorScreen: () => null }))
vi.mock('@/screens/auth/VerifyEmailScreen', () => ({ VerifyEmailScreen: () => null }))
vi.mock('@/screens/charts/ChartsScreen', () => ({ ChartsScreen: () => null }))
vi.mock('@/screens/find-friends/FindFriendsScreen', () => ({ FindFriendsScreen: () => null }))
vi.mock('@/screens/friend-requests/FriendRequestsScreen', () => ({
  FriendRequestsScreen: () => null,
}))
vi.mock('@/screens/friends/FriendsScreen', () => ({ FriendsScreen: () => null }))
vi.mock('@/screens/home/HomeScreen', () => ({ HomeScreen: () => null }))
vi.mock('@/screens/library/LibraryScreen', () => ({ LibraryScreen: () => null }))
vi.mock('@/screens/liked-songs/LikedSongsScreen', () => ({ LikedSongsScreen: () => null }))
vi.mock('@/screens/lyrics/LyricsScreen', () => ({ LyricsScreen: () => null }))
vi.mock('@/screens/notifications/NotificationsScreen', () => ({ NotificationsScreen: () => null }))
vi.mock('@/screens/not-found/NotFoundScreen', () => ({ NotFoundScreen: () => null }))
vi.mock('@/screens/playlist/PlaylistScreen', () => ({ PlaylistScreen: () => null }))
vi.mock('@/screens/profile/ProfileScreen', () => ({ ProfileScreen: () => null }))
vi.mock('@/screens/queue/QueueScreen', () => ({ QueueScreen: () => null }))
vi.mock('@/screens/recents/RecentsScreen', () => ({ RecentsScreen: () => null }))
vi.mock('@/screens/search/SearchScreen', () => ({ SearchScreen: () => null }))
vi.mock('@/screens/settings/SettingsScreen', () => ({ SettingsScreen: () => null }))
vi.mock('@/screens/stats/StatsScreen', () => ({ StatsScreen: () => null }))
vi.mock('@/screens/user/UserScreen', () => ({ UserScreen: () => null }))
vi.mock('@/widgets/shell/AppShell', () => ({ AppShell: () => null }))
vi.mock('./RouteError', () => ({ RouteError: () => null }))
vi.mock('./requireSession', () => ({ requireSession: vi.fn() }))

type Screen = () => ReactNode
type Case = [address: string, screen: Screen, parent: AnyRoute]

const shell: Case[] = [
  [ROUTES.home, HomeScreen, mainRoute],
  [ROUTES.search, SearchScreen, mainRoute],
  [ROUTES.library, LibraryScreen, mainRoute],
  [ROUTES.likedSongs, LikedSongsScreen, mainRoute],
  [ROUTES.queue, QueueScreen, mainRoute],
  [ROUTES.recents, RecentsScreen, mainRoute],
  [ROUTES.charts, ChartsScreen, mainRoute],
  [ROUTES.lyrics, LyricsScreen, mainRoute],
  [ROUTES.activity, ActivityScreen, mainRoute],
  [ROUTES.notifications, NotificationsScreen, mainRoute],
  [ROUTES.stats, StatsScreen, mainRoute],
  [ROUTES.profile, ProfileScreen, mainRoute],
  [ROUTES.settings, SettingsScreen, mainRoute],
  [ROUTES.friends, FriendsScreen, mainRoute],
  [ROUTES.friendRequests, FriendRequestsScreen, mainRoute],
  [ROUTES.findFriends, FindFriendsScreen, mainRoute],
  [ROUTES.album('a1'), AlbumScreen, mainRoute],
  [ROUTES.artist('nova'), ArtistScreen, mainRoute],
  [ROUTES.playlist('p1'), PlaylistScreen, mainRoute],
  [ROUTES.user('sam'), UserScreen, mainRoute],
]

const auth: Case[] = [
  [ROUTES.login, LoginScreen, rootRoute],
  [ROUTES.twoFactorLogin, TwoFactorScreen, rootRoute],
  [ROUTES.registration, RegistrationScreen, rootRoute],
  [ROUTES.forgotPassword, ForgotPasswordScreen, rootRoute],
  [ROUTES.resetPassword, ResetPasswordScreen, rootRoute],
  [ROUTES.verifyEmail, VerifyEmailScreen, rootRoute],
]

describe('router', () => {
  it.each([...shell, ...auth])(
    'renders %s with its screen and error state',
    (address, screen, parent) => {
      const [branch, , found] = router.getMatchedRoutes(address)
      expect(found?.options.component).toBe(screen)
      expect(found?.options.errorComponent).toBe(RouteError)
      expect(found?.parentRoute).toBe(parent)
      expect(branch).toContain(parent)
    },
  )

  it('keeps sign-in screens outside the guarded shell', () => {
    const [branch] = router.getMatchedRoutes(ROUTES.login)
    expect(branch).not.toContain(mainRoute)
  })

  it('reads entity params from the address', () => {
    expect(router.getMatchedRoutes(ROUTES.album('a1'))[1]).toMatchObject({ id: 'a1' })
    expect(router.getMatchedRoutes(ROUTES.artist('nova'))[1]).toMatchObject({ username: 'nova' })
    expect(router.getMatchedRoutes(ROUTES.playlist('p1'))[1]).toMatchObject({ id: 'p1' })
    expect(router.getMatchedRoutes(ROUTES.user('sam'))[1]).toMatchObject({ username: 'sam' })
  })

  it('answers the bare window address with the redirecting index route', () => {
    expect(router.getMatchedRoutes('/')[2]).toBe(indexRoute)
  })

  it('does not preload screens and restores scroll on navigation', () => {
    expect(router.options.defaultPreload).toBe(false)
    expect(router.options.scrollRestoration).toBe(true)
  })
})
