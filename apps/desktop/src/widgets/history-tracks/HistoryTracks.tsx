import { useQuery } from '@tanstack/react-query'
import { History } from 'lucide-react'
import { historyQuery } from '@/entities/history/api/historyQuery'
import { usePlayCollection } from '@/features/play-collection/usePlayCollection'
import type { Track } from '@/shared/api/schemas/catalog'
import { useT } from '@/shared/i18n/useT'
import { QueryBoundary } from '@/shared/ui/QueryBoundary'
import { StateMessage } from '@/shared/ui/StateMessage'
import { CollectionSkeleton } from '@/shared/ui/content/CollectionSkeleton'
import { TrackTable } from '@/widgets/track-table/TrackTable'

type HistoryTableProps = {
  tracks: readonly Track[]
}

const HISTORY_CONTEXT = { kind: 'other', id: 'history', name: null } as const

const HistoryTable = ({ tracks }: HistoryTableProps) => {
  const player = usePlayCollection({ context: HISTORY_CONTEXT, tracks })
  return <TrackTable album="lookup" player={player} tracks={tracks} />
}

/** The listener's recently played tracks, newest first, as a playable track table. */
export const HistoryTracks = () => {
  const t = useT()
  const history = useQuery({
    ...historyQuery(1),
    select: (page) => page.data.map(({ track }) => track),
  })

  return (
    <QueryBoundary
      empty={
        <StateMessage
          description={t('library.historyEmptyDescription')}
          icon={History}
          title={t('library.historyEmptyTitle')}
        />
      }
      isEmpty={(tracks) => tracks.length === 0}
      loading={<CollectionSkeleton />}
      query={history}
    >
      {(tracks) => <HistoryTable tracks={tracks} />}
    </QueryBoundary>
  )
}
