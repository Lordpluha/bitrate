import type { BitratePlayerElement } from '@bitrate/player/contract'
import { useEffect } from 'react'
import { useShallow } from 'zustand/react/shallow'
import {
  selectCurrentKey,
  selectCurrentTrack,
  selectNextKey,
  selectNextTrack,
} from '../model/selectors'
import { toPlayerSource } from '../model/toPlayerSource'
import { usePlayerStore } from '../model/usePlayerStore'

/** Keeps the playing element's source, prefetch target, metadata and modes in step with the queue. */
export const useSyncPlayerElement = (element: BitratePlayerElement | null) => {
  const { track, key, nextTrack, nextKey, shuffle, repeat } = usePlayerStore(
    useShallow((state) => ({
      track: selectCurrentTrack(state),
      key: selectCurrentKey(state),
      nextTrack: selectNextTrack(state),
      nextKey: selectNextKey(state),
      shuffle: state.shuffle,
      repeat: state.repeat,
    })),
  )

  useEffect(() => {
    if (!element) return
    element.trackTitle = track?.title ?? ''
    element.artist = track?.artists.map(({ name }) => name).join(', ') ?? ''
    element.coverUrl = track?.coverUrl ?? ''
    element.source = toPlayerSource(key, track)
  }, [element, track, key])

  useEffect(() => {
    if (element) element.next = toPlayerSource(nextKey, nextTrack)
  }, [element, nextTrack, nextKey])

  useEffect(() => {
    if (!element) return
    element.isShuffled = shuffle
    element.repeatMode = repeat
  }, [element, shuffle, repeat])
}
