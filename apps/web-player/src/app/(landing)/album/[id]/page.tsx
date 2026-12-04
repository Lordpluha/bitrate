import { getPublicAlbum, listPublicAlbums } from '@entities/Album/api/server'
import { getPublicArtistById } from '@entities/Artist/api/server'
import { ROUTES } from '@shared/routes'
import { JsonLd } from '@shared/seo'
import { buildEntityMetadata } from '@shared/utils/entityMetadata'
import { getAlbumCoverUrl } from '@shared/utils/mediaUrl'
import {
  albumJsonLd,
  PublicAlbumPage,
  toPublicRelease,
} from '@views/PublicCatalog'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

/** How many of the artist's other releases the page links to. */
const OTHER_ALBUMS = 10

export const generateMetadata = async ({
  params,
}: PageProps<'/album/[id]'>): Promise<Metadata> => {
  const album = await getPublicAlbum((await params).id)
  if (!album) return {}
  const artist = await getPublicArtistById(album.artistId)
  const title = artist ? `${album.title} by ${artist.username}` : album.title

  return buildEntityMetadata({
    description: album.description ?? `Listen to ${title} for free on Bitrate.`,
    image: album.cover ? getAlbumCoverUrl(album.cover) : undefined,
    path: ROUTES.publicAlbum(album.id),
    title,
  })
}

export default async function PublicAlbumRoute({
  params,
}: PageProps<'/album/[id]'>) {
  const album = await getPublicAlbum((await params).id)
  if (!album) notFound()
  const [artist, albums] = await Promise.all([
    getPublicArtistById(album.artistId),
    listPublicAlbums({ artistId: album.artistId, maxItems: OTHER_ALBUMS + 1 }),
  ])
  const artistName = artist?.username ?? null

  return (
    <>
      <JsonLd node={albumJsonLd({ album, artistName })} />
      <PublicAlbumPage
        album={toPublicRelease(album)}
        artistName={artistName}
        otherAlbums={albums
          .filter(({ id }) => id !== album.id)
          .slice(0, OTHER_ALBUMS)
          .map(toPublicRelease)}
        tracks={(album.tracks ?? []).map(({ duration, id, title }) => ({
          duration,
          id,
          title,
        }))}
      />
    </>
  )
}
