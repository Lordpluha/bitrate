import type { AlbumResponse } from '@entities/Album'
import { ROUTES } from '@shared/routes'
import { type JsonLdNode, toAbsoluteUrl } from '@shared/seo'
import { getArtistAvatarUrl } from '@shared/utils/mediaUrl'
import type { PublicArtist } from '../model/publicArtist.types'

type ArtistJsonLdInput = { albums: AlbumResponse[]; artist: PublicArtist }

/** An artist and their releases as schema.org `MusicGroup`. */
export const artistJsonLd = ({
  albums,
  artist,
}: ArtistJsonLdInput): JsonLdNode => ({
  '@type': 'MusicGroup',
  album: albums.map(({ id, title }) => ({
    '@type': 'MusicAlbum',
    name: title,
    url: toAbsoluteUrl(ROUTES.publicAlbum(id)),
  })),
  description: artist.bio ?? undefined,
  image: artist.avatar
    ? toAbsoluteUrl(getArtistAvatarUrl(artist.avatar))
    : undefined,
  name: artist.username,
  url: toAbsoluteUrl(ROUTES.publicArtist(artist.username)),
})
