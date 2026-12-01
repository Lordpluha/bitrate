import { createRoute } from '@tanstack/react-router'
import { AlbumScreen } from '@/screens/album/AlbumScreen'
import { ArtistScreen } from '@/screens/artist/ArtistScreen'
import { PendingScreen } from '@/screens/pending/PendingScreen'
import { PlaylistScreen } from '@/screens/playlist/PlaylistScreen'
import { mainRoute } from './mainRoute'
import { RouteError } from './RouteError'

/*
 * Screens with a path parameter, declared with literal paths so their params stay typed:
 * each screen reads them with `getRouteApi('/main/…/$param').useParams()`.
 */

const albumRoute = createRoute({
  getParentRoute: () => mainRoute,
  path: 'album/$id',
  component: AlbumScreen,
  errorComponent: RouteError,
})

const artistRoute = createRoute({
  getParentRoute: () => mainRoute,
  path: 'artist/$username',
  component: ArtistScreen,
  errorComponent: RouteError,
})

const playlistRoute = createRoute({
  getParentRoute: () => mainRoute,
  path: 'playlist/$id',
  component: PlaylistScreen,
  errorComponent: RouteError,
})

const userRoute = createRoute({
  getParentRoute: () => mainRoute,
  path: 'user/$username',
  component: PendingScreen,
  errorComponent: RouteError,
})

export const entityScreens = [albumRoute, artistRoute, playlistRoute, userRoute] as const
