import { defineBitratePlayer } from '@bitrate/player'
import type { BitratePlayerElement } from '@bitrate/player/contract'
import { useCallback, useEffect, useState } from 'react'
import { streamingTransport } from '../api/streamingTransport'
import { registerPlayerElement } from '../model/playerElement'
import { usePlayerStore } from '../model/usePlayerStore'
import { usePlayerElementEvents } from './usePlayerElementEvents'
import { useSyncPlayerElement } from './useSyncPlayerElement'

/**
 * The one `<bitrate-player>` that plays. It has no chrome of its own: the player bar and Now
 * Playing mirror it. It owns the OS media session, so the media keys and the system's
 * now-playing widget work, and the tray reaches it through the store.
 */
export const PlayerHost = () => {
  const [element, setElement] = useState<BitratePlayerElement | null>(null)

  const attach = useCallback((node: BitratePlayerElement | null) => {
    if (!node) return setElement(null)
    void defineBitratePlayer().then(() => {
      const { next, previous, toggleShuffle, cycleRepeat } = usePlayerStore.getState()
      node.streaming = streamingTransport
      node.mediaSession = true
      node.onNext = next
      node.onPrevious = previous
      node.onShuffleToggle = toggleShuffle
      node.onRepeatToggle = cycleRepeat
      setElement(node)
    })
  }, [])

  useEffect(() => {
    registerPlayerElement(element)
    return () => registerPlayerElement(null)
  }, [element])

  useSyncPlayerElement(element)
  usePlayerElementEvents(element)

  return <bitrate-player chrome="none" hidden ref={attach} />
}
