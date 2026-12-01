import type { HistoryEntry } from '@/entities/history/api/historyQuery'
import { usePlayCollection } from '@/features/play-collection/usePlayCollection'
import { TrackTable } from '@/widgets/track-table/TrackTable'
import type { DayKey } from '../model/groupByDay'
import { DayHeading } from './DayHeading'

export type DayGroupProps = {
  day: DayKey
  entries: readonly HistoryEntry[]
}

/** One day of Recents: its heading and a playable table of what was played. */
export const DayGroup = ({ day, entries }: DayGroupProps) => {
  const tracks = entries.map(({ track }) => track)
  const player = usePlayCollection({
    context: { kind: 'other', id: `recents:${day}`, name: null },
    tracks,
  })

  return (
    <section className="flex flex-col gap-3">
      <DayHeading day={day} />
      <TrackTable album="lookup" player={player} tracks={tracks} />
    </section>
  )
}
