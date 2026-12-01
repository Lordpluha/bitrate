import type { PlayerTrack } from '@/entities/player/model/types'
import { ArtistCredit } from '@/entities/player/ui/ArtistCredit'
import { LikeTrackButton } from '@/features/like-track/LikeTrackButton'
import { ROUTES } from '@/shared/config/routes'
import { AppLink } from '@/shared/ui/AppLink'
import { Cover } from '@/shared/ui/Cover'

export type PlayerTrackInfoProps = {
  track: PlayerTrack
}

/** The player bar's left side: cover, title (to its album), artists and the heart. */
export const PlayerTrackInfo = ({ track }: PlayerTrackInfoProps) => (
  <div className="flex w-[320px] min-w-0 items-center gap-3.5">
    <Cover className="size-[60px]" src={track.coverUrl} />
    <div className="flex min-w-0 flex-col gap-1">
      {track.albumId ? (
        <AppLink
          className="truncate font-semibold text-foreground text-sm hover:underline"
          href={ROUTES.album(track.albumId)}
        >
          {track.title}
        </AppLink>
      ) : (
        <span className="truncate font-semibold text-foreground text-sm">{track.title}</span>
      )}
      <ArtistCredit artists={track.artists} className="truncate text-text-secondary text-xs" />
    </div>
    <LikeTrackButton trackId={track.id} />
  </div>
)
