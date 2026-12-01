import { useQuery } from '@tanstack/react-query'
import { likedAlbumsQuery } from '@/entities/album/api/likedAlbumsQuery'
import { likedPlaylistsQuery } from '@/entities/playlist/api/likedPlaylistsQuery'
import { myPlaylistsQuery } from '@/entities/playlist/api/myPlaylistsQuery'
import { ROUTES } from '@/shared/config/routes'
import { mediaUrl } from '@/shared/lib/mediaUrl'

/** One row of the sidebar library. */
export type LibraryItem = {
  id: string
  kind: 'playlist' | 'album'
  title: string
  /** Owner of a playlist, or nothing when it is the listener's own. */
  owner: string | null
  coverUrl: string | null
  href: string
}

/**
 * The library: the listener's own playlists first, then saved playlists and albums. Pending
 * until the first list arrives; an error in any list is surfaced so the panel can offer retry.
 */
export const useLibraryItems = () => {
  const mine = useQuery(myPlaylistsQuery)
  const savedPlaylists = useQuery(likedPlaylistsQuery)
  const savedAlbums = useQuery(likedAlbumsQuery)

  const items: LibraryItem[] = [
    ...(mine.data ?? []).map((playlist) => ({
      id: playlist.id,
      kind: 'playlist' as const,
      title: playlist.title,
      owner: null,
      coverUrl: mediaUrl(playlist.cover, 'playlists/covers'),
      href: ROUTES.playlist(playlist.id),
    })),
    ...(savedPlaylists.data ?? []).map((playlist) => ({
      id: playlist.id,
      kind: 'playlist' as const,
      title: playlist.title,
      owner: playlist.user?.username ?? null,
      coverUrl: mediaUrl(playlist.cover, 'playlists/covers'),
      href: ROUTES.playlist(playlist.id),
    })),
    ...(savedAlbums.data ?? []).map((album) => ({
      id: album.id,
      kind: 'album' as const,
      title: album.title,
      owner: null,
      coverUrl: mediaUrl(album.cover, 'albums/covers'),
      href: ROUTES.album(album.id),
    })),
  ]

  const queries = [mine, savedPlaylists, savedAlbums]
  return {
    items,
    isPending: queries.every((query) => query.isPending),
    isError: queries.some((query) => query.isError),
    retry: () => {
      for (const query of queries) if (query.isError) void query.refetch()
    },
  }
}
