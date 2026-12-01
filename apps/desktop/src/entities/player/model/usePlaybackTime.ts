import { useEffect, useState } from 'react'
import { subscribePlayerElement } from './playerElement'

/** How often the position is read; a lyric line lasts seconds, so four reads a second suffice. */
const POLL_MS = 250

/**
 * The playing element's position in seconds, kept current while a screen that follows it
 * (Lyrics) is open. Reads stop when the screen closes.
 */
export const usePlaybackTime = () => {
  const [seconds, setSeconds] = useState(0)

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined
    const unsubscribe = subscribePlayerElement((element) => {
      clearInterval(timer)
      if (!element) return
      timer = setInterval(() => setSeconds(element.state.currentTime), POLL_MS)
    })
    return () => {
      clearInterval(timer)
      unsubscribe()
    }
  }, [])

  return seconds
}
