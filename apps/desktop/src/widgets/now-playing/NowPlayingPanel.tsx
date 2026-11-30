import { Minimize2 } from 'lucide-react'
import { selectCurrentTrack } from '@/entities/player/model/selectors'
import { usePlayerStore } from '@/entities/player/model/usePlayerStore'
import { ArtistCredit } from '@/entities/player/ui/ArtistCredit'
import { LikeTrackButton } from '@/features/like-track/LikeTrackButton'
import { useT } from '@/shared/i18n/useT'
import { Cover } from '@/shared/ui/Cover'
import { IconButton } from '@/shared/ui/IconButton'
import { useShellLayoutStore } from '../shell/useShellLayoutStore'
import { UpNext } from './UpNext'

/** The design's `Shell/Now Playing Panel` (318 px): artwork, identity, like and what is next. */
export const NowPlayingPanel = () => {
  const t = useT()
  const track = usePlayerStore(selectCurrentTrack)
  const hide = useShellLayoutStore((state) => state.toggleNowPlaying)

  if (!track) return null

  return (
    <aside
      aria-label={t('shell.nowPlaying')}
      className="flex h-full w-[318px] flex-col gap-3.5 overflow-y-auto border-border border-l p-5"
    >
      <div className="flex h-7 items-center justify-between">
        <span className="flex items-center gap-2 font-medium text-[10px] text-foreground-secondary uppercase tracking-[0.12em]">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
          {t('shell.nowPlaying')}
        </span>
        <IconButton icon={Minimize2} label={t('common.close')} onClick={hide} tone="accent" />
      </div>
      <Cover className="aspect-square w-full" src={track.coverUrl} />
      <div className="flex items-center gap-3.5">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <h2 className="truncate font-sans font-semibold text-[25px] text-foreground">
            {track.title}
          </h2>
          <ArtistCredit
            artists={track.artists}
            className="truncate text-[13px] text-text-secondary"
          />
        </div>
        <LikeTrackButton size={22} trackId={track.id} />
      </div>
      <UpNext />
    </aside>
  )
}
