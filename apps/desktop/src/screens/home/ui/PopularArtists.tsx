import { useQuery } from '@tanstack/react-query'
import { chartArtistsQuery } from '@/entities/discovery/api/chartArtistsQuery'
import { ROUTES } from '@/shared/config/routes'
import { useT } from '@/shared/i18n/useT'
import { mediaUrl } from '@/shared/lib/mediaUrl'
import { CardGrid } from '@/shared/ui/content/CardGrid'
import { MediaCard } from '@/shared/ui/content/MediaCard'
import { SectionHeader } from '@/shared/ui/content/SectionHeader'

/**
 * The design's `Popular artists` shelf, from the global chart. It is extra to the feed, so
 * while it loads, fails or is empty the shelf is simply left out.
 */
export const PopularArtists = () => {
  const t = useT()
  const artists = useQuery(chartArtistsQuery('global'))

  if (!artists.data?.length) return null

  return (
    <section className="flex flex-col gap-4">
      <SectionHeader
        href={ROUTES.charts}
        showAllLabel={t('content.showAll')}
        title={t('content.home.popularArtists')}
      />
      <CardGrid singleRow>
        {artists.data.map((artist) => (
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
  )
}
