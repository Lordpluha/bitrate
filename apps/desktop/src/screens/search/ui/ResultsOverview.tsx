import type { SearchResponse } from '@/shared/api/schemas/search'
import { useT } from '@/shared/i18n/useT'
import { SectionHeader } from '@/shared/ui/content/SectionHeader'
import type { CollectionType } from '../model/hitHref'
import { HitCards } from './HitCards'
import { SongHits } from './SongHits'
import { TopResult } from './TopResult'

export type ResultsOverviewProps = {
  results: SearchResponse
  onPlayTrack: (trackId: string) => void
}

/** How many songs sit beside the top result. */
const OVERVIEW_SONGS = 4
const SHELVES: readonly CollectionType[] = ['artists', 'albums', 'playlists']

/** The `All` tab: top result and songs side by side, then a shelf per kind that has hits. */
export const ResultsOverview = ({ results, onPlayTrack }: ResultsOverviewProps) => {
  const t = useT()
  const top = results.topResult ?? results.data.tracks[0] ?? null
  const songs = results.data.tracks.slice(0, OVERVIEW_SONGS)

  return (
    <div className="flex flex-col gap-8">
      {(top || songs.length > 0) && (
        <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-6">
          {top && (
            <section className="flex flex-col gap-4">
              <SectionHeader title={t('search.topResult')} />
              <TopResult hit={top} onPlayTrack={onPlayTrack} />
            </section>
          )}
          {songs.length > 0 && (
            <section className="col-start-2 flex flex-col gap-4">
              <SectionHeader title={t('search.types.tracks')} />
              <SongHits hits={songs} onPlay={onPlayTrack} />
            </section>
          )}
        </div>
      )}
      {SHELVES.filter((type) => results.data[type].length > 0).map((type) => (
        <section className="flex flex-col gap-4" key={type}>
          <SectionHeader title={t(`search.types.${type}`)} />
          <HitCards hits={results.data[type]} singleRow type={type} />
        </section>
      ))}
    </div>
  )
}
