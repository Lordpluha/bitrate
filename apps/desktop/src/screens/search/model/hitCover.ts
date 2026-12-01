import type { SearchResult, SearchType } from '@/shared/api/schemas/search'
import { type MediaFolder, mediaUrl } from '@/shared/lib/mediaUrl'

const FOLDERS: Record<SearchType, MediaFolder> = {
  tracks: 'tracks/covers',
  albums: 'albums/covers',
  artists: 'artists/avatars',
  playlists: 'playlists/covers',
}

/** A hit's artwork: the cover, or the avatar for artists. */
export const hitCover = (hit: SearchResult, type: SearchType) => mediaUrl(hit.image, FOLDERS[type])
