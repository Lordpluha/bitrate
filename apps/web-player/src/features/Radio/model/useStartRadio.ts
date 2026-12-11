'use client'

import { toast } from '@bitrate/ui-react'
import {
  continuationPlaylistId,
  type PlayerTrack,
  usePlayerStore,
} from '@entities/Player'
import { useState } from 'react'
import { loadContinuationTracks } from '@/features/Radio/model/loadContinuationTracks'
import { useAuth } from '@/shared/hooks'
import { useI18n } from '@/shared/i18n'

type StartRadioInput = { track: PlayerTrack }

/** Starts a station seeded by a track: the track plays first, similar tracks follow. */
export const useStartRadio = () => {
  const { t } = useI18n()
  const { isAuthenticated } = useAuth()
  const playPlaylist = usePlayerStore((state) => state.playPlaylist)
  const [isStarting, setIsStarting] = useState(false)

  const startRadio = async ({ track }: StartRadioInput) => {
    setIsStarting(true)
    try {
      const next = await loadContinuationTracks({
        knownIds: new Set([track.id]),
        report: isAuthenticated,
        seedTrackId: track.id,
        surface: 'RADIO',
      })
      playPlaylist({
        currentPlaylistId: continuationPlaylistId({
          kind: 'radio',
          seedTrackId: track.id,
        }),
        currentPlaylistName: t('radio.name', { name: track.title }),
        startTrack: track,
        startTrackIndex: 0,
        tracks: [track, ...next],
      })
    } catch {
      toast.error(t('radio.failed'))
    } finally {
      setIsStarting(false)
    }
  }

  return { isStarting, startRadio }
}
