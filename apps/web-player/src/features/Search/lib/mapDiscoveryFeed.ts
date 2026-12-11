import type {
  DiscoveryFeedItem,
  DiscoveryPlaylist,
  DiscoveryTrack,
} from '@/entities/Discovery'
import type { MediaCardItem } from '@/features/Search/model/types'
import { ROUTES } from '@/shared/routes'
import {
  getAlbumCoverUrl,
  getPlaylistCoverUrl,
  getTrackCoverUrl,
} from '@/shared/utils/mediaUrl'

export const mapDiscoveryFeedItem = (
  sectionId: string,
  item: DiscoveryFeedItem,
): MediaCardItem => {
  if (sectionId === 'new-releases') {
    return {
      description: item.artist?.username ?? 'Album',
      href: ROUTES.album(item.id),
      id: item.id,
      image: getAlbumCoverUrl(item.cover),
      playKind: 'album',
      title: item.title,
    }
  }

  if (sectionId === 'popular-playlists') {
    return {
      description: item.user?.username ?? item.description ?? 'Playlist',
      href: ROUTES.playlist(item.id),
      id: item.id,
      image: getPlaylistCoverUrl(item.cover),
      playKind: 'playlist',
      title: item.title,
    }
  }

  /** There is no track page, so a track card points at its artist instead. */
  return {
    description: item.artist?.username ?? 'Track',
    href: item.artist?.username
      ? ROUTES.artist(item.artist.username)
      : item.artistId
        ? ROUTES.artistById(item.artistId)
        : undefined,
    exploration: item.exploration,
    id: item.id,
    image: getTrackCoverUrl(item.cover),
    playKind: 'track',
    reason: item.reason,
    title: item.title,
  }
}

export const mapDiscoveryPlaylist = (
  playlist: DiscoveryPlaylist,
): MediaCardItem => ({
  description: playlist.user?.username ?? playlist.description ?? 'Playlist',
  href: ROUTES.playlist(playlist.id),
  id: playlist.id,
  image: getPlaylistCoverUrl(playlist.cover),
  playKind: 'playlist',
  title: playlist.title,
})

export const mapDiscoveryTrack = (track: DiscoveryTrack): MediaCardItem => ({
  description: track.artist?.username ?? 'Track',
  href: track.artist?.username
    ? ROUTES.artist(track.artist.username)
    : track.artistId
      ? ROUTES.artistById(track.artistId)
      : undefined,
  id: track.id,
  image: getTrackCoverUrl(track.cover),
  playKind: 'track',
  title: track.title,
})
