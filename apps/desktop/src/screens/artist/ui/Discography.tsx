import { useState } from 'react'
import { useAlbumKind } from '@/entities/album/model/useAlbumKind'
import type { Album } from '@/shared/api/schemas/catalog'
import { ROUTES } from '@/shared/config/routes'
import { useT } from '@/shared/i18n/useT'
import { mediaUrl } from '@/shared/lib/mediaUrl'
import { FilterChip } from '@/shared/ui/FilterChip'
import { MediaCard } from '@/shared/ui/content/MediaCard'
import { SectionHeader } from '@/shared/ui/content/SectionHeader'
import { filterReleases, type ReleaseFilter } from '../model/filterReleases'

export type DiscographyProps = {
  albums: readonly Album[]
}

const FILTERS: readonly ReleaseFilter[] = ['popular', 'albums', 'singles']

/** The design's `Discography`: release-type chips over the artist's releases. */
export const Discography = ({ albums }: DiscographyProps) => {
  const t = useT()
  const kind = useAlbumKind()
  const [filter, setFilter] = useState<ReleaseFilter>('popular')
  const labels: Record<ReleaseFilter, string> = {
    popular: t('content.artist.popularReleases'),
    albums: t('content.artist.albums'),
    singles: t('content.artist.singles'),
  }

  return (
    <section className="flex flex-col gap-4">
      <SectionHeader title={t('content.artist.discography')} />
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">{t('content.artist.discography')}</legend>
        {FILTERS.map((option) => (
          <FilterChip active={filter === option} key={option} onClick={() => setFilter(option)}>
            {labels[option]}
          </FilterChip>
        ))}
      </fieldset>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-4">
        {filterReleases(albums, filter).map((album) => (
          <MediaCard
            coverUrl={mediaUrl(album.cover, 'albums/covers')}
            href={ROUTES.album(album.id)}
            key={album.id}
            subtitle={[album.releaseDate?.slice(0, 4), kind(album.type)]
              .filter(Boolean)
              .join(' · ')}
            title={album.title}
          />
        ))}
      </div>
    </section>
  )
}
