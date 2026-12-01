import { defineBitratePlayer } from '@bitrate/player'
import type { BitratePlayerElement } from '@bitrate/player/contract'
import { useCallback, useEffect, useState } from 'react'
import { subscribePlayerElement } from '../model/playerElement'

/**
 * A ref callback for a `<bitrate-player>` that mirrors the playing one: it renders and controls
 * that element's playback with no media of its own, so every surface shows the same state.
 */
export const usePlayerMirror = () => {
  const [mirror, setMirror] = useState<BitratePlayerElement | null>(null)

  const ref = useCallback((node: BitratePlayerElement | null) => {
    if (!node) return setMirror(null)
    void defineBitratePlayer().then(() => setMirror(node))
  }, [])

  useEffect(() => {
    if (!mirror) return
    return subscribePlayerElement((root) => {
      mirror.mirror = root
    })
  }, [mirror])

  return ref
}
