import { useQuery } from '@tanstack/react-query'
import { SearchX } from 'lucide-react'
import { useState } from 'react'
import { searchQuery } from '@/entities/search/api/searchQuery'
import { usePlayTrackIds } from '@/features/play-track-ids/usePlayTrackIds'
import type { SearchResponse, SearchType } from '@/shared/api/schemas/search'
import { useT } from '@/shared/i18n/useT'
import { FailureState } from '@/shared/ui/FailureState'
import { QueryBoundary } from '@/shared/ui/QueryBoundary'
import { StateMessage } from '@/shared/ui/StateMessage'
import { HitCards } from './HitCards'
import { ResultsOverview } from './ResultsOverview'
import { SearchFilters } from './SearchFilters'
import { SearchSkeleton } from './SearchSkeleton'
import { SongHits } from './SongHits'

export type SearchResultsProps = {
  query: string
}

/** A single-kind tab lists this many hits. */
const TAB_LIMIT = 30

const hasHits = ({ data }: SearchResponse) =>
  data.tracks.length + data.artists.length + data.albums.length + data.playlists.length > 0

/** `Search / Results`: filter chips over the overview or one kind's full list. */
export const SearchResults = ({ query }: SearchResultsProps) => {
  const t = useT()
  const [type, setType] = useState<SearchType | null>(null)
  const results = useQuery(
    searchQuery({ query, type: type ?? undefined, limit: type ? TAB_LIMIT : undefined }),
  )
  const playIds = usePlayTrackIds({ kind: 'search', id: query, name: query })
  const playTrack = (trackId: string) =>
    void playIds(results.data?.data.tracks.map(({ id }) => id) ?? [trackId], trackId)

  return (
    <div className="flex h-full flex-col gap-6 p-8">
      <SearchFilters onChange={setType} value={type} />
      <QueryBoundary
        empty={
          <StateMessage
            className="flex-1"
            description={t('search.noResultsDescription')}
            icon={SearchX}
            title={t('search.noResultsTitle', { query })}
          />
        }
        error={(retry) => (
          <FailureState
            description={t('search.errorDescription')}
            onRetry={retry}
            title={t('search.errorTitle')}
          />
        )}
        isEmpty={(data) => !hasHits(data)}
        loading={<SearchSkeleton />}
        query={results}
      >
        {(data) => {
          if (type === null) return <ResultsOverview onPlayTrack={playTrack} results={data} />
          if (type === 'tracks') return <SongHits hits={data.data.tracks} onPlay={playTrack} />
          return <HitCards hits={data.data[type]} type={type} />
        }}
      </QueryBoundary>
    </div>
  )
}
