import type { BitratePlayerElement, BitratePlayerStateDetail } from '@bitrate/player/contract'
import { useEffect } from 'react'
import { usePlayerStore } from '../model/usePlayerStore'

/** Reports the element's status to the store and moves the queue on when a track ends. */
export const usePlayerElementEvents = (element: BitratePlayerElement | null) => {
  useEffect(() => {
    if (!element) return
    const { setStatus, trackEnded } = usePlayerStore.getState()

    const onState = (event: Event) => {
      const { status } = (event as CustomEvent<BitratePlayerStateDetail>).detail
      setStatus(status)
    }
    const onEnded = () => trackEnded()

    element.addEventListener('statechange', onState)
    element.addEventListener('ended', onEnded)
    return () => {
      element.removeEventListener('statechange', onState)
      element.removeEventListener('ended', onEnded)
    }
  }, [element])
}
