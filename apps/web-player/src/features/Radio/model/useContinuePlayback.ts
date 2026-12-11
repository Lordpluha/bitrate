'use client'

import {
  continuationOf,
  continuationPlaylistId,
  continuationSeedOf,
  nextContinuation,
  usePlayerStore,
} from '@entities/Player'
import { selectAutoplay, useSettingsStore } from '@entities/Settings'
import { useEffect, useRef } from 'react'
import { loadContinuationTracks } from '@/features/Radio/model/loadContinuationTracks'
import { useAuth } from '@/shared/hooks'
import { useI18n } from '@/shared/i18n'

/**
 * Keeps music going: refills a station as it runs low and, with the `autoplay` setting on,
 * continues any list with similar tracks near its end. Each list position is tried once, so an
 * empty answer does not loop.
 */
export const useContinuePlayback = () => {
  const { t } = useI18n()
  const { isAuthenticated } = useAuth()
  const autoplay = useSettingsStore(selectAutoplay)
  const currentPlaylistId = usePlayerStore((state) => state.currentPlaylistId)
  const currentTrack = usePlayerStore((state) => state.currentTrack)
  const currentTrackIndex = usePlayerStore((state) => state.currentTrackIndex)
  const playlist = usePlayerStore((state) => state.playlist)
  const queue = usePlayerStore((state) => state.queue)
  const repeatMode = usePlayerStore((state) => state.repeatMode)
  const continuePlaylist = usePlayerStore((state) => state.continuePlaylist)
  const tried = useRef<string | null>(null)

  const kind = nextContinuation({
    autoplay,
    currentPlaylistId,
    currentTrack,
    currentTrackIndex,
    playlist,
    queue,
    repeatMode,
  })
  const seedTrackId =
    kind === 'radio'
      ? continuationSeedOf({ currentPlaylistId })
      : (currentTrack?.id ?? null)
  const attempt =
    kind && seedTrackId
      ? `${currentPlaylistId}|${playlist.length}|${currentTrackIndex}`
      : null

  useEffect(() => {
    if (!kind || !seedTrackId || !attempt || tried.current === attempt) return
    tried.current = attempt
    const knownIds = new Set(playlist.map((track) => track.id))
    const isAutoplay = kind === 'autoplay'
    void loadContinuationTracks({
      knownIds,
      report: isAuthenticated,
      seedTrackId,
      surface: isAutoplay ? 'AUTOPLAY' : 'RADIO',
    })
      .then((tracks) => {
        if (tracks.length === 0) return
        continuePlaylist({
          currentPlaylistId:
            isAutoplay && continuationOf({ currentPlaylistId }) !== 'autoplay'
              ? continuationPlaylistId({ kind: 'autoplay', seedTrackId })
              : (currentPlaylistId ?? ''),
          currentPlaylistName: isAutoplay
            ? t('radio.autoplay')
            : (usePlayerStore.getState().currentPlaylistName ?? ''),
          tracks,
        })
      })
      .catch(() => undefined)
  }, [
    attempt,
    continuePlaylist,
    currentPlaylistId,
    isAuthenticated,
    kind,
    playlist,
    seedTrackId,
    t,
  ])
}
