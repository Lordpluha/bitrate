import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { togglePlayback } from '@/entities/player/model/togglePlayback'
import type { PlaybackContext } from '@/entities/player/model/types'
import { usePlayerStore } from '@/entities/player/model/usePlayerStore'
import { resolveTrackArtists } from '@/entities/track/model/resolveTrackArtists'
import { toPlayerTrack } from '@/entities/track/model/toPlayerTrack'
import type { Track } from '@/shared/api/schemas/catalog'

export type PlayCollectionInput = {
  context: PlaybackContext
  tracks: readonly Track[]
  /** Shown for tracks without their own cover (album pages). */
  fallbackCover?: string | null
}

const sameContext = (a: PlaybackContext | null, b: PlaybackContext) =>
  a !== null && a.kind === b.kind && a.id === b.id

/**
 * Plays a collection — an album, playlist, liked songs, an artist's top tracks — from a given
 * track. Pressing play on the collection that is already playing pauses or resumes it instead
 * of starting over; `isCurrent` and `isPlaying` drive that button's icon.
 */
export const usePlayCollection = ({ context, tracks, fallbackCover }: PlayCollectionInput) => {
  const queryClient = useQueryClient()
  const isCurrent = usePlayerStore((state) => sameContext(state.context, context))
  const isPlaying = usePlayerStore((state) => isCurrent && state.status === 'playing')
  const playTracks = usePlayerStore((state) => state.playTracks)

  const playFrom = useCallback(
    async (startIndex = 0) => {
      if (tracks.length === 0) return
      const artists = await resolveTrackArtists(queryClient, tracks)
      playTracks({
        tracks: tracks.map((track) => toPlayerTrack(track, artists, fallbackCover)),
        startIndex,
        context,
      })
    },
    [context, fallbackCover, playTracks, queryClient, tracks],
  )

  const toggle = useCallback(() => {
    if (isCurrent) togglePlayback()
    else void playFrom(0)
  }, [isCurrent, playFrom])

  return { isCurrent, isPlaying, playFrom, toggle }
}
