import { X } from 'lucide-react'
import type { PlayerTrack } from '@/entities/player/model/types'
import { formatDuration } from '@/shared/lib/formatDuration'
import { Cover } from '@/shared/ui/Cover'
import { IconButton } from '@/shared/ui/IconButton'

export type QueueRowProps = {
  track: PlayerTrack
  removeLabel: string
  onRemove: () => void
}

/** An upcoming track in Now Playing: cover, title, artist, length, and a remove control. */
export const QueueRow = ({ track, removeLabel, onRemove }: QueueRowProps) => (
  <li className="group flex h-[66px] items-center gap-3 border-border border-b last:border-b-0">
    <Cover className="size-12" src={track.coverUrl} />
    <span className="flex min-w-0 flex-1 flex-col gap-[5px]">
      <span className="truncate font-semibold text-[13px] text-foreground">{track.title}</span>
      <span className="truncate text-[11px] text-muted-foreground">
        {track.artists.map(({ name }) => name).join(', ')}
      </span>
    </span>
    <span className="text-[11px] text-text-secondary tabular-nums">
      {formatDuration(track.duration)}
    </span>
    <IconButton
      className="opacity-0 focus-visible:opacity-100 group-hover:opacity-100"
      icon={X}
      label={removeLabel}
      onClick={onRemove}
    />
  </li>
)
