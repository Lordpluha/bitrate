import { Disc3 } from 'lucide-react'
import { useAlbumLike } from '@/entities/album/api/useAlbumLike'
import { ArtistName } from '@/entities/artist/ui/ArtistName'
import { ShufflePlayButton } from '@/features/play-collection/ShufflePlayButton'
import { usePlayCollection } from '@/features/play-collection/usePlayCollection'
import type { Album } from '@/shared/api/schemas/catalog'
import { useT } from '@/shared/i18n/useT'
import { mediaUrl } from '@/shared/lib/mediaUrl'
import { StateMessage } from '@/shared/ui/StateMessage'
import { CollectionHeader } from '@/shared/ui/content/CollectionHeader'
import { PlayButton } from '@/shared/ui/content/PlayButton'
import { SaveButton } from '@/shared/ui/content/SaveButton'
import { useCollectionSummary } from '@/shared/ui/content/useCollectionSummary'
import { TrackTable } from '@/widgets/track-table/TrackTable'
import { useAlbumKind } from '@/entities/album/model/useAlbumKind'

export type AlbumContentProps = {
  album: Album
}

/** A loaded album: the collection header, its actions and the tracks in order. */
export const AlbumContent = ({ album }: AlbumContentProps) => {
  const t = useT()
  const summary = useCollectionSummary()
  const kind = useAlbumKind()
  const tracks = album.tracks ?? []
  const like = useAlbumLike(album.id)
  const player = usePlayCollection({
    context: { kind: 'album', id: album.id, name: album.title },
    tracks,
    fallbackCover: album.cover,
  })
  const year = album.releaseDate?.slice(0, 4)

  return (
    <div className="flex flex-col gap-6 p-8">
      <CollectionHeader
        coverUrl={mediaUrl(album.cover, 'albums/covers')}
        kind={kind(album.type)}
        meta={
          <>
            <ArtistName
              artist={album.artist}
              artistId={album.artistId}
              className="font-semibold text-foreground text-sm"
            />
            {year && <span>· {year}</span>}
            <span>· {summary(tracks)}</span>
          </>
        }
        title={album.title}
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
        <SaveButton onToggle={like.toggle} pending={like.isPending} saved={like.isLiked} />
      </div>
      {tracks.length === 0 ? (
        <StateMessage
          description={t('content.album.emptyDescription')}
          icon={Disc3}
          title={t('content.album.emptyTitle')}
        />
      ) : (
        <TrackTable
          album={{ id: album.id, title: album.title }}
          fallbackCover={album.cover}
          player={player}
          tracks={tracks}
        />
      )}
    </div>
  )
}
