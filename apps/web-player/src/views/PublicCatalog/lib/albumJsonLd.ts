import type { AlbumResponse } from '@entities/Album'
import { ROUTES } from '@shared/routes'
import { type JsonLdNode, toAbsoluteUrl } from '@shared/seo'
import { getAlbumCoverUrl } from '@shared/utils/mediaUrl'

/** A compilation is an album release; schema.org has no release type of its own for it. */
const RELEASE_TYPE = {
  ALBUM: 'AlbumRelease',
  COMPILATION: 'AlbumRelease',
  EP: 'EPRelease',
  SINGLE: 'SingleRelease',
} as const satisfies Record<NonNullable<AlbumResponse['type']>, string>

type AlbumJsonLdInput = {
  album: AlbumResponse
  /** The album artist's username; null when the account is gone. */
  artistName: string | null
}

/** An album, its artist and its tracks as schema.org `MusicAlbum`. */
export const albumJsonLd = ({
  album,
  artistName,
}: AlbumJsonLdInput): JsonLdNode => ({
  '@type': 'MusicAlbum',
  albumReleaseType: `https://schema.org/${RELEASE_TYPE[album.type ?? 'ALBUM']}`,
  byArtist: artistName
    ? {
        '@type': 'MusicGroup',
        name: artistName,
        url: toAbsoluteUrl(ROUTES.publicArtist(artistName)),
      }
    : undefined,
  datePublished: album.releaseDate?.slice(0, 10),
  image: toAbsoluteUrl(getAlbumCoverUrl(album.cover)),
  name: album.title,
  numTracks: album.tracks?.length,
  track: album.tracks?.map(({ duration, title }) => ({
    '@type': 'MusicRecording',
    duration: duration ? `PT${Math.round(duration)}S` : undefined,
    name: title,
  })),
  url: toAbsoluteUrl(ROUTES.publicAlbum(album.id)),
})
