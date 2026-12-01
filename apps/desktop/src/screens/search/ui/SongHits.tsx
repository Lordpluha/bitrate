import { cn } from '@bitrate/ui-react'
import { AudioLines } from 'lucide-react'
import { selectCurrentTrack } from '@/entities/player/model/selectors'
import { usePlayerStore } from '@/entities/player/model/usePlayerStore'
import type { SearchResult } from '@/shared/api/schemas/search'
import { useT } from '@/shared/i18n/useT'
import { Cover } from '@/shared/ui/Cover'
import { hitCover } from '../model/hitCover'

export type SongHitsProps = {
  hits: readonly SearchResult[]
  /** Plays the listed songs from the one picked. */
  onPlay: (trackId: string) => void
}

/** The design's numbered `Songs` list; a row plays the results from that song on. */
export const SongHits = ({ hits, onPlay }: SongHitsProps) => {
  const t = useT()
  const currentTrackId = usePlayerStore((state) => selectCurrentTrack(state)?.id ?? null)

  return (
    <ol className="flex flex-col">
      {hits.map((hit, index) => {
        const playing = hit.id === currentTrackId
        return (
          <li key={hit.id}>
            <button
              aria-current={playing || undefined}
              aria-label={`${t('content.play')} ${hit.title}`}
              className="flex h-14 w-full items-center gap-4 rounded-lg px-2 text-left transition-colors hover:bg-surface-hover"
              onClick={() => onPlay(hit.id)}
              type="button"
            >
              <span className="w-5 text-center font-display font-semibold text-foreground">
                {playing ? <AudioLines className="mx-auto size-4 text-primary" /> : index + 1}
              </span>
              <Cover className="size-10" src={hitCover(hit, 'tracks')} />
              <span className="flex min-w-0 flex-col">
                <span
                  className={cn(
                    'truncate font-semibold text-sm',
                    playing ? 'text-primary' : 'text-foreground',
                  )}
                >
                  {hit.title}
                </span>
                <span className="truncate text-muted-foreground text-xs">{hit.subtitle}</span>
              </span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}
