'use client'

import { selectMusicPlayer, usePlayerStore } from '@entities/Player'
import {
  RecommendationReasonLine,
  reportRecommendationEvent,
  useSimilarTracks,
} from '@entities/Recommendation'
import { usePlayCollection } from '@features/PlayCollection'
import { useI18n } from '@shared/i18n'
import { MediaImage } from '@shared/ui/MediaImage'
import { getTrackCoverUrl } from '@shared/utils/mediaUrl'
import { useEffect } from 'react'
import { useAuth } from '@/shared/hooks'

/** How many similar tracks the Now Playing panel lists. */
const SIMILAR_SHOWN = 5
const LOADING_ROWS = ['similar-0', 'similar-1', 'similar-2']

/**
 * Tracks the same listeners play, beside the full Now Playing view (docs/specs/recommendations.md,
 * stage 2). A row plays that track; what was shown and played is recorded for a signed-in listener.
 */
export const SimilarTracks = () => {
  const { t } = useI18n()
  const { isAuthenticated } = useAuth()
  const { currentTrack } = usePlayerStore(selectMusicPlayer)
  const playCollection = usePlayCollection()
  const similar = useSimilarTracks({ trackId: currentTrack?.id ?? null })
  const shown = (similar.data ?? []).slice(0, SIMILAR_SHOWN)

  /** Each answer is shown once, so its impressions are recorded once. */
  useEffect(() => {
    if (!isAuthenticated || !similar.data) return
    similar.data.slice(0, SIMILAR_SHOWN).forEach((track, position) => {
      reportRecommendationEvent({
        event: {
          action: 'IMPRESSION',
          exploration: track.exploration,
          position,
          reasonKind: track.reason.kind,
          surface: 'SIMILAR',
          trackId: track.id,
        },
      })
    })
  }, [isAuthenticated, similar.data])

  if (!currentTrack || similar.isError) return null

  return (
    <section aria-labelledby="similar-tracks-title" className="flex flex-col">
      <h2
        className="flex h-7.5 items-center text-xs font-semibold text-foreground uppercase"
        id="similar-tracks-title"
      >
        {t('similar.title')}
      </h2>
      {similar.isPending ? (
        <ul aria-busy className="flex flex-col gap-2">
          {LOADING_ROWS.map((row) => (
            <li
              className="h-14 animate-pulse rounded-md bg-surface"
              key={row}
            />
          ))}
        </ul>
      ) : shown.length === 0 ? (
        <p className="py-2 text-xs text-muted-foreground">
          {t('similar.none')}
        </p>
      ) : (
        <ul>
          {shown.map((track, position) => (
            <li className="border-b border-border py-2" key={track.id}>
              <button
                className="group flex w-full items-center gap-3 text-left"
                onClick={() => {
                  if (isAuthenticated) {
                    reportRecommendationEvent({
                      event: {
                        action: 'PLAY',
                        exploration: track.exploration,
                        position,
                        reasonKind: track.reason.kind,
                        surface: 'SIMILAR',
                        trackId: track.id,
                      },
                    })
                  }
                  void playCollection({
                    id: track.id,
                    kind: 'track',
                    title: track.title,
                  })
                }}
                type="button"
              >
                <MediaImage
                  alt=""
                  className="size-10 shrink-0 rounded-md object-cover"
                  fallback="track"
                  height={40}
                  src={getTrackCoverUrl(track.cover)}
                  unoptimized
                  width={40}
                />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="sr-only">{t('common.play')} </span>
                  <span className="truncate text-[13px] font-semibold text-foreground group-hover:text-text-brand">
                    {track.title}
                  </span>
                  <span className="truncate text-[11px] text-muted-foreground">
                    {track.artist.username}
                  </span>
                </span>
              </button>
              <RecommendationReasonLine
                exploration={track.exploration}
                reason={track.reason}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
