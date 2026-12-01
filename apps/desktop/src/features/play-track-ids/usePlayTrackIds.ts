import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import type { PlaybackContext } from '@/entities/player/model/types'
import { usePlayerStore } from '@/entities/player/model/usePlayerStore'
import { trackQuery } from '@/entities/track/api/trackQuery'
import { resolveTrackArtists } from '@/entities/track/model/resolveTrackArtists'
import { toPlayerTrack } from '@/entities/track/model/toPlayerTrack'
import type { Track } from '@/shared/api/schemas/catalog'

/**
 * Plays tracks known only by id (search hits) from the one the listener picked. The tracks
 * are loaded first; one that no longer exists is skipped rather than failing the whole list.
 */
export const usePlayTrackIds = (context: PlaybackContext) => {
  const queryClient = useQueryClient()
  const playTracks = usePlayerStore((state) => state.playTracks)

  return useCallback(
    async (ids: readonly string[], startId: string) => {
      const loaded = await Promise.allSettled(
        ids.map((id) => queryClient.fetchQuery(trackQuery(id))),
      )
      const tracks = loaded.flatMap((result): Track[] =>
        result.status === 'fulfilled' ? [result.value] : [],
      )
      const startIndex = tracks.findIndex((track) => track.id === startId)
      if (startIndex < 0) return
      const artists = await resolveTrackArtists(queryClient, tracks)
      playTracks({
        tracks: tracks.map((track) => toPlayerTrack(track, artists)),
        startIndex,
        context,
      })
    },
    [context, playTracks, queryClient],
  )
}
