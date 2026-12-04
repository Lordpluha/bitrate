import { Heart } from 'lucide-react'
import { useSessionUser } from '@/entities/session/model/useSessionUser'
import { ShufflePlayButton } from '@/features/play-collection/ShufflePlayButton'
import { usePlayCollection } from '@/features/play-collection/usePlayCollection'
import { useT } from '@/shared/i18n/useT'
import { StateMessage } from '@/shared/ui/StateMessage'
import { CollectionHeader } from '@/shared/ui/content/CollectionHeader'
import { LikedCover } from '@/shared/ui/content/LikedCover'
import { PlayButton } from '@/shared/ui/content/PlayButton'
import { useCollectionSummary } from '@/shared/ui/content/useCollectionSummary'
import { TrackTable } from '@/widgets/track-table/TrackTable'
import type { Track } from '@/shared/api/schemas/catalog'

export type LikedSongsContentProps = {
  tracks: Track[]
}

/** The loaded Liked Songs: the gradient header, its actions and the tracks. */
export const LikedSongsContent = ({ tracks }: LikedSongsContentProps) => {
  const t = useT()
  const user = useSessionUser()
  const summary = useCollectionSummary()
  const player = usePlayCollection({
    context: { kind: 'liked', id: null, name: t('content.liked.title') },
    tracks,
  })

  return (
    <div className="flex flex-col gap-6 p-8">
      <CollectionHeader
        artwork={<LikedCover className="size-[200px] rounded-xl shadow-2xl" iconSize={72} />}
        coverUrl={null}
        kind={t('content.kinds.playlist')}
        meta={
          <>
            {user && <span className="font-semibold text-foreground text-sm">{user.username}</span>}
            <span>· {summary(tracks)}</span>
          </>
        }
        title={t('content.liked.title')}
      />
      {tracks.length === 0 ? (
        <StateMessage
          description={t('content.liked.emptyDescription')}
          icon={Heart}
          title={t('content.liked.emptyTitle')}
        />
      ) : (
        <>
          <div className="flex items-center gap-[18px]">
            <PlayButton
              onClick={player.toggle}
              pauseLabel={t('content.pause')}
              playLabel={t('content.play')}
              playing={player.isPlaying}
            />
            <ShufflePlayButton player={player} />
          </div>
          <TrackTable album="lookup" player={player} tracks={tracks} />
        </>
      )}
    </div>
  )
}
