import { useQuery } from '@tanstack/react-query'
import { artistFeaturingQuery } from '@/entities/artist/api/artistFeaturingQuery'
import { relatedArtistsQuery } from '@/entities/artist/api/relatedArtistsQuery'
import { ROUTES } from '@/shared/config/routes'
import { useT } from '@/shared/i18n/useT'
import { mediaUrl } from '@/shared/lib/mediaUrl'
import { CardGrid } from '@/shared/ui/content/CardGrid'
import { MediaCard } from '@/shared/ui/content/MediaCard'
import { SectionHeader } from '@/shared/ui/content/SectionHeader'

export type ArtistShelvesProps = {
  artistId: string
  name: string
}

/**
 * `Featuring {name}` playlists and `Fans also like` artists. Both are extras: a shelf that
 * is loading, failed or empty is left out rather than blocking the page.
 */
export const ArtistShelves = ({ artistId, name }: ArtistShelvesProps) => {
  const t = useT()
  const featuring = useQuery(artistFeaturingQuery(artistId)).data ?? []
  const related = useQuery(relatedArtistsQuery(artistId)).data ?? []

  return (
    <>
      {featuring.length > 0 && (
        <section className="flex flex-col gap-4">
          <SectionHeader title={t('content.artist.featuring', { name })} />
          <CardGrid singleRow>
            {featuring.map((playlist) => (
              <MediaCard
                coverUrl={mediaUrl(playlist.cover, 'playlists/covers')}
                href={ROUTES.playlist(playlist.id)}
                key={playlist.id}
                subtitle={t('content.kinds.playlist')}
                title={playlist.title}
              />
            ))}
          </CardGrid>
        </section>
      )}
      {related.length > 0 && (
        <section className="flex flex-col gap-4">
          <SectionHeader title={t('content.artist.related')} />
          <CardGrid singleRow>
            {related.map((artist) => (
              <MediaCard
                coverUrl={mediaUrl(artist.avatar, 'artists/avatars')}
                href={ROUTES.artist(artist.username)}
                key={artist.id}
                round
                subtitle={t('content.kinds.artist')}
                title={artist.username}
              />
            ))}
          </CardGrid>
        </section>
      )}
    </>
  )
}
