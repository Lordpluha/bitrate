import { ListMusic } from 'lucide-react'
import { usePlaylistLike } from '@/entities/playlist/api/usePlaylistLike'
import { useSessionUser } from '@/entities/session/model/useSessionUser'
import { ShufflePlayButton } from '@/features/play-collection/ShufflePlayButton'
import { usePlayCollection } from '@/features/play-collection/usePlayCollection'
import type { PlaylistDetail } from '@/shared/api/schemas/playlist'
import { ROUTES } from '@/shared/config/routes'
import { useT } from '@/shared/i18n/useT'
import { mediaUrl } from '@/shared/lib/mediaUrl'
import { AppLink } from '@/shared/ui/AppLink'
import { StateMessage } from '@/shared/ui/StateMessage'
import { CollectionHeader } from '@/shared/ui/content/CollectionHeader'
import { PlayButton } from '@/shared/ui/content/PlayButton'
import { SaveButton } from '@/shared/ui/content/SaveButton'
import { useCollectionSummary } from '@/shared/ui/content/useCollectionSummary'
import { TrackTable } from '@/widgets/track-table/TrackTable'

export type PlaylistContentProps = {
  playlist: PlaylistDetail
}

/** A loaded playlist: header, actions (save only someone else's) and its tracks. */
export const PlaylistContent = ({ playlist }: PlaylistContentProps) => {
  const t = useT()
  const summary = useCollectionSummary()
  const me = useSessionUser()
  const like = usePlaylistLike(playlist.id)
  const { tracks } = playlist
  const player = usePlayCollection({
    context: { kind: 'playlist', id: playlist.id, name: playlist.title },
    tracks,
  })
  const owner = playlist.user

  return (
    <div className="flex flex-col gap-6 p-8">
      <CollectionHeader
        coverUrl={mediaUrl(playlist.cover, 'playlists/covers')}
        kind={t('content.kinds.playlist')}
        meta={
          <>
            {owner && (
              <AppLink
                className="font-semibold text-foreground text-sm hover:underline"
                href={ROUTES.user(owner.username)}
              >
                {owner.username}
              </AppLink>
            )}
            <span>· {summary(tracks)}</span>
          </>
        }
        title={playlist.title}
      />
      <div className="flex items-center gap-[18px]">
        <PlayButton
          disabled={tracks.length === 0}
          onClick={player.toggle}
          pauseLabel={t('content.pause')}
          playLabel={t('content.play')}
          playing={player.isPlaying}
        />
        <ShufflePlayButton player={player} />
        {me?.id !== playlist.userId && (
          <SaveButton onToggle={like.toggle} pending={like.isPending} saved={like.isLiked} />
        )}
      </div>
      {playlist.description && (
        <p className="max-w-2xl text-muted-foreground text-sm">{playlist.description}</p>
      )}
      {tracks.length === 0 ? (
        <StateMessage
          description={t('content.playlist.emptyDescription')}
          icon={ListMusic}
          title={t('content.playlist.emptyTitle')}
        />
      ) : (
        <TrackTable album="lookup" player={player} tracks={tracks} />
      )}
    </div>
  )
}
