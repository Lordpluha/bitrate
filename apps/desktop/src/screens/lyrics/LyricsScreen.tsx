import { useQuery } from '@tanstack/react-query'
import { Music, TextQuote } from 'lucide-react'
import { selectCurrentTrack } from '@/entities/player/model/selectors'
import { usePlayerStore } from '@/entities/player/model/usePlayerStore'
import { ArtistCredit } from '@/entities/player/ui/ArtistCredit'
import { trackQuery } from '@/entities/track/api/trackQuery'
import { useT } from '@/shared/i18n/useT'
import { Cover } from '@/shared/ui/Cover'
import { QueryBoundary } from '@/shared/ui/QueryBoundary'
import { SkeletonLine } from '@/shared/ui/SkeletonLine'
import { StateMessage } from '@/shared/ui/StateMessage'
import { parseLyrics } from './model/parseLyrics'
import { LyricLines } from './ui/LyricLines'

/** `Lyrics`: the playing song's words, following along when they are synced. */
export const LyricsScreen = () => {
  const t = useT()
  const current = usePlayerStore(selectCurrentTrack)
  const track = useQuery({ ...trackQuery(current?.id ?? ''), enabled: current !== null })

  if (!current) {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <StateMessage
          description={t('content.lyrics.nothingDescription')}
          icon={Music}
          title={t('content.lyrics.nothingTitle')}
        />
      </div>
    )
  }

  const none = (
    <StateMessage
      description={t('content.lyrics.noneDescription')}
      icon={TextQuote}
      title={t('content.lyrics.noneTitle')}
    />
  )

  return (
    <div className="flex flex-col gap-6 p-8">
      <header className="flex items-center gap-3">
        <Cover className="size-12" src={current.coverUrl} />
        <div className="flex min-w-0 flex-col">
          <h1 className="truncate font-semibold text-foreground text-sm">{current.title}</h1>
          <ArtistCredit artists={current.artists} className="truncate text-primary text-xs" />
        </div>
      </header>
      <QueryBoundary
        empty={none}
        isEmpty={(data) => !data.lyrics?.trim()}
        loading={
          <div aria-busy="true" className="flex flex-col gap-4" role="status">
            <span className="sr-only">{t('common.loading')}</span>
            <SkeletonLine className="h-8 w-2/3" />
            <SkeletonLine className="h-8 w-1/2" />
            <SkeletonLine className="h-8 w-3/5" />
          </div>
        }
        notFound={none}
        query={track}
      >
        {(data) => <LyricLines key={data.id} lyrics={parseLyrics(data.lyrics ?? '')} />}
      </QueryBoundary>
    </div>
  )
}
