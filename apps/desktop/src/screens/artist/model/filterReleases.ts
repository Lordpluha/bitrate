import type { Album } from '@/shared/api/schemas/catalog'

/** The discography chips: everything newest first, full albums, or the shorter releases. */
export type ReleaseFilter = 'popular' | 'albums' | 'singles'

/** The releases a chip shows; a release without a type counts as an album. */
export const filterReleases = (albums: readonly Album[], filter: ReleaseFilter): Album[] => {
  if (filter === 'popular') return [...albums]
  const isAlbum = (album: Album) => (album.type ?? 'ALBUM') === 'ALBUM'
  return albums.filter((album) => (filter === 'albums' ? isAlbum(album) : !isAlbum(album)))
}
