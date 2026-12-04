import type { SearchResult } from '@/shared/api/schemas/search'
import { useT } from '@/shared/i18n/useT'
import { CardGrid } from '@/shared/ui/content/CardGrid'
import { MediaCard } from '@/shared/ui/content/MediaCard'
import { hitCover } from '../model/hitCover'
import { type CollectionType, collectionHref } from '../model/hitHref'

export type HitCardsProps = {
  type: CollectionType
  hits: readonly SearchResult[]
  /** One clipped row on the overview; a wrapping grid on a single-kind tab. */
  singleRow?: boolean
}

/** Album, artist or playlist hits as the design's cards. */
export const HitCards = ({ type, hits, singleRow = false }: HitCardsProps) => {
  const t = useT()
  const kind = {
    albums: t('content.kinds.album'),
    artists: t('content.kinds.artist'),
    playlists: t('content.kinds.playlist'),
  }[type]

  return (
    <CardGrid singleRow={singleRow}>
      {hits.map((hit) => (
        <MediaCard
          coverUrl={hitCover(hit, type)}
          href={collectionHref(hit, type)}
          key={hit.id}
          round={type === 'artists'}
          subtitle={type === 'artists' || !hit.subtitle ? kind : `${kind} · ${hit.subtitle}`}
          title={hit.title}
        />
      ))}
    </CardGrid>
  )
}
