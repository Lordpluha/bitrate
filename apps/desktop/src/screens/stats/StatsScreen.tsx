import { useQuery } from '@tanstack/react-query'
import { BarChart3 } from 'lucide-react'
import { useState } from 'react'
import { topArtistsQuery } from '@/entities/discovery/api/topArtistsQuery'
import { type StatsRange, topTracksQuery } from '@/entities/discovery/api/topTracksQuery'
import { useT } from '@/shared/i18n/useT'
import { FailureState } from '@/shared/ui/FailureState'
import { FilterChip } from '@/shared/ui/FilterChip'
import { SkeletonLine } from '@/shared/ui/SkeletonLine'
import { StateMessage } from '@/shared/ui/StateMessage'
import { StatsContent } from './ui/StatsContent'

const RANGES: readonly StatsRange[] = ['short', 'medium', 'long']

/**
 * `Your listening`: the listener's top tracks and artists over 4 weeks, 6 months or all time.
 * The design's minutes, streak, genre and by-day cards wait for an analytics endpoint.
 */
export const StatsScreen = () => {
  const t = useT()
  const [range, setRange] = useState<StatsRange>('short')
  const tracks = useQuery(topTracksQuery(range))
  const artists = useQuery(topArtistsQuery(range))
  const retry = () => {
    if (tracks.isError) void tracks.refetch()
    if (artists.isError) void artists.refetch()
  }

  const body = () => {
    if (tracks.isPending || artists.isPending) {
      return (
        <div aria-busy="true" className="grid grid-cols-[2fr_1fr] gap-5" role="status">
          <span className="sr-only">{t('common.loading')}</span>
          <SkeletonLine className="h-[360px] rounded-2xl" />
          <SkeletonLine className="h-[360px] rounded-2xl" />
        </div>
      )
    }
    if (tracks.isError || artists.isError) {
      return (
        <FailureState
          description={t('social.stats.errorDescription')}
          onRetry={retry}
          title={t('social.stats.errorTitle')}
        />
      )
    }
    if (tracks.data.length === 0 && artists.data.length === 0) {
      return (
        <StateMessage
          description={t('social.stats.notEnoughDescription')}
          icon={BarChart3}
          title={t('social.stats.notEnoughTitle')}
        />
      )
    }
    return <StatsContent artists={artists.data} range={range} tracks={tracks.data} />
  }

  return (
    <div className="flex flex-col gap-6 p-8">
      <header className="flex flex-col gap-1">
        <h1 className="font-display font-semibold text-[34px] text-foreground">
          {t('social.stats.title')}
        </h1>
        <p className="text-muted-foreground text-sm">{t('social.stats.subtitle')}</p>
      </header>
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">{t('social.stats.ranges')}</legend>
        {RANGES.map((option) => (
          <FilterChip active={range === option} key={option} onClick={() => setRange(option)}>
            {t(`social.stats.${option}`)}
          </FilterChip>
        ))}
      </fieldset>
      {body()}
    </div>
  )
}
