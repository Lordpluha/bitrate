import { listPublicAlbums } from '@entities/Album/api/server'
import {
  getPublicArtist,
  getPublicArtistById,
} from '@entities/Artist/api/server'
import { decodeRouteSegment, isEntityIdSegment, ROUTES } from '@shared/routes'
import { JsonLd } from '@shared/seo'
import { buildEntityMetadata } from '@shared/utils/entityMetadata'
import { getArtistAvatarUrl } from '@shared/utils/mediaUrl'
import {
  artistJsonLd,
  PublicArtistPage,
  toPublicRelease,
} from '@views/PublicCatalog'
import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'

/** Well above any one artist's catalogue; keeps the page bounded. */
const MAX_ALBUMS = 200

export const generateMetadata = async ({
  params,
}: PageProps<'/artist/[username]'>): Promise<Metadata> => {
  const artist = await getPublicArtist(
    decodeRouteSegment((await params).username),
  )
  if (!artist) return {}

  return buildEntityMetadata({
    description:
      artist.bio ??
      `Listen to ${artist.username} for free on Bitrate: albums, EPs and singles.`,
    image: artist.avatar ? getArtistAvatarUrl(artist.avatar) : undefined,
    path: ROUTES.publicArtist(artist.username),
    title: `${artist.username}: songs and albums`,
  })
}

export default async function PublicArtistRoute({
  params,
}: PageProps<'/artist/[username]'>) {
  const username = decodeRouteSegment((await params).username)

  /* links shared from the player may still carry the artist id */
  if (isEntityIdSegment(username)) {
    const current = await getPublicArtistById(username)
    if (current) redirect(ROUTES.publicArtist(current.username))
  }

  const artist = await getPublicArtist(username)
  if (!artist) notFound()
  const albums = await listPublicAlbums({
    artistId: artist.id,
    maxItems: MAX_ALBUMS,
  })

  return (
    <>
      <JsonLd node={artistJsonLd({ albums, artist })} />
      <PublicArtistPage albums={albums.map(toPublicRelease)} artist={artist} />
    </>
  )
}
