import { formatDuration } from '@shared/utils/apiHelpers'
import type { PublicTrack } from '../model/publicRelease.types'

type PublicTrackListProps = { tracks: PublicTrack[] }

/** An album's running order, to read; playing it needs the player. */
export const PublicTrackList = ({ tracks }: PublicTrackListProps) => (
  <ol className="flex flex-col">
    {tracks.map(({ duration, id, title }, index) => (
      <li
        className="flex items-center gap-4 border-b border-border px-2 py-3 text-sm"
        key={id}
      >
        <span
          aria-hidden="true"
          className="w-6 text-right text-muted-foreground tabular-nums"
        >
          {index + 1}
        </span>
        <span className="min-w-0 flex-1 truncate font-medium">{title}</span>
        {duration ? (
          <span className="text-muted-foreground tabular-nums">
            {formatDuration(Math.round(duration))}
          </span>
        ) : null}
      </li>
    ))}
  </ol>
)
