import { useQuery } from '@tanstack/react-query'
import { Heart } from 'lucide-react'
import { likedTracksQuery } from '@/entities/track/api/likedTracksQuery'
import { usePlayCollection } from '@/features/play-collection/usePlayCollection'
import type { Track } from '@/shared/api/schemas/catalog'
import { useT } from '@/shared/i18n/useT'
import { QueryBoundary } from '@/shared/ui/QueryBoundary'
import { StateMessage } from '@/shared/ui/StateMessage'
import { CollectionSkeleton } from '@/shared/ui/content/CollectionSkeleton'
import { TrackTable } from '@/widgets/track-table/TrackTable'

type LikedTableProps = {
  tracks: readonly Track[]
}

const LikedTable = ({ tracks }: LikedTableProps) => {
  const t = useT()
  const player = usePlayCollection({
    context: { kind: 'liked', id: null, name: t('content.liked.title') },
    tracks,
  })
  return <TrackTable album="lookup" player={player} tracks={tracks} />
}

/** `Liked tracks`: the same list as Liked Songs, inside the library. */
export const LikedTracksTab = () => {
  const t = useT()
  const liked = useQuery(likedTracksQuery)

  return (
    <QueryBoundary
      empty={
        <StateMessage
          description={t('content.liked.emptyDescription')}
          icon={Heart}
          title={t('content.liked.emptyTitle')}
        />
      }
      isEmpty={(tracks) => tracks.length === 0}
      loading={<CollectionSkeleton />}
      query={liked}
    >
      {(tracks) => <LikedTable tracks={tracks} />}
    </QueryBoundary>
  )
}
