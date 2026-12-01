import { useQuery } from '@tanstack/react-query'
import { TrendingUp } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { chartArtistsQuery } from '@/entities/discovery/api/chartArtistsQuery'
import { chartTracksQuery } from '@/entities/discovery/api/chartTracksQuery'
import { useT } from '@/shared/i18n/useT'
import { FailureState } from '@/shared/ui/FailureState'
import { FilterChip } from '@/shared/ui/FilterChip'
import { QueryBoundary } from '@/shared/ui/QueryBoundary'
import { StateMessage } from '@/shared/ui/StateMessage'
import { ChartArtistList } from './ui/ChartArtistList'
import { ChartSkeleton } from './ui/ChartSkeleton'
import { ChartTrackList } from './ui/ChartTrackList'

const CHARTS = ['songs', 'artists', 'rising'] as const

type Chart = (typeof CHARTS)[number]

/** `Trending & charts`: the global song and artist charts and what is rising this week. */
export const ChartsScreen = () => {
  const t = useT()
  const [chart, setChart] = useState<Chart>('songs')
  const trackScope = chart === 'rising' ? 'viral' : 'global'
  const tracks = useQuery({ ...chartTracksQuery(trackScope), enabled: chart !== 'artists' })
  const artists = useQuery({ ...chartArtistsQuery('global'), enabled: chart === 'artists' })

  const states = {
    empty: (
      <StateMessage
        description={t('content.charts.emptyDescription')}
        icon={TrendingUp}
        title={t('content.charts.emptyTitle')}
      />
    ),
    error: (retry: () => void): ReactNode => (
      <FailureState
        description={t('content.charts.errorDescription')}
        onRetry={retry}
        title={t('content.charts.errorTitle')}
      />
    ),
    loading: <ChartSkeleton />,
    isEmpty: (list: readonly unknown[]) => list.length === 0,
  }

  return (
    <div className="flex flex-col gap-6 p-8">
      <h1 className="font-display font-semibold text-[34px] text-foreground">
        {t('content.charts.title')}
      </h1>
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">{t('content.charts.tabs')}</legend>
        {CHARTS.map((option) => (
          <FilterChip active={chart === option} key={option} onClick={() => setChart(option)}>
            {t(`content.charts.${option}`)}
          </FilterChip>
        ))}
      </fieldset>
      {chart === 'artists' ? (
        <QueryBoundary query={artists} {...states}>
          {(list) => <ChartArtistList artists={list} />}
        </QueryBoundary>
      ) : (
        <QueryBoundary query={tracks} {...states}>
          {(list) => (
            <ChartTrackList
              key={trackScope}
              scope={trackScope}
              title={t(`content.charts.${chart}`)}
              tracks={list}
            />
          )}
        </QueryBoundary>
      )}
    </div>
  )
}
