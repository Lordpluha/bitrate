import { selectCurrentTrack } from '@/entities/player/model/selectors'
import { usePlayerStore } from '@/entities/player/model/usePlayerStore'
import { usePlayerMirror } from '@/entities/player/ui/usePlayerMirror'
import { PlayerActions } from './PlayerActions'
import { PlayerTrackInfo } from './PlayerTrackInfo'

/**
 * The design's `Shell/Player Bar` (88 px). The transport, seek and volume are the player
 * element's own parts inside a mirror of the playing element, laid out to the design here.
 */
export const PlayerBar = () => {
  const track = usePlayerStore(selectCurrentTrack)
  const mirrorRef = usePlayerMirror()

  if (!track) return null

  return (
    <bitrate-player
      chrome="none"
      className="flex h-[88px] shrink-0 items-center gap-6 rounded-2xl border border-border bg-card px-[22px] [--bitrate-player-accent:var(--color-primary)] [--bitrate-player-play-background:var(--color-primary)] [--bitrate-player-play-foreground:var(--color-primary-foreground)] [--bitrate-player-play-size:46px] [--bitrate-player-thumb-color:var(--color-primary)] [--bitrate-player-track-color:var(--color-surface)] [--bitrate-player-transport-gap:22px]"
      ref={mirrorRef}
    >
      <PlayerTrackInfo track={track} />
      <div className="flex min-w-0 flex-1 flex-col items-center gap-2">
        <bitrate-player-transport controls="shuffle prev play next repeat" />
        <bitrate-player-seek className="w-full max-w-[496px]" variant="full" />
      </div>
      <PlayerActions />
      <bitrate-player-error className="sr-only" />
    </bitrate-player>
  )
}
