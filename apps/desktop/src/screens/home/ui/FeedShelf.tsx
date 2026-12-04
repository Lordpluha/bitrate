import { useAlbumKind } from '@/entities/album/model/useAlbumKind'
import type { FeedSection } from '@/entities/discovery/api/feedQuery'
import { ROUTES } from '@/shared/config/routes'
import { useT } from '@/shared/i18n/useT'
import { mediaUrl } from '@/shared/lib/mediaUrl'
import { CardGrid } from '@/shared/ui/content/CardGrid'
import { MediaCard } from '@/shared/ui/content/MediaCard'
import { SectionHeader } from '@/shared/ui/content/SectionHeader'
import { TrackShelf } from './TrackShelf'

export type FeedShelfProps = {
  section: FeedSection
}

/** One section of the recommendations feed, drawn by what its items are. */
export const FeedShelf = ({ section }: FeedShelfProps) => {
  const t = useT()
  const albumKind = useAlbumKind()

  if (section.id === 'made-for-you' || section.id === 'on-repeat') {
    return <TrackShelf id={section.id} title={section.title} tracks={section.items} />
  }

  return (
    <section className="flex flex-col gap-4">
      <SectionHeader title={section.title} />
      <CardGrid singleRow>
        {section.id === 'new-releases'
          ? section.items.map((album) => (
              <MediaCard
                coverUrl={mediaUrl(album.cover, 'albums/covers')}
                href={ROUTES.album(album.id)}
                key={album.id}
                subtitle={[albumKind(album.type), album.artist?.username]
                  .filter(Boolean)
                  .join(' · ')}
                title={album.title}
              />
            ))
          : section.items.map((playlist) => (
              <MediaCard
                coverUrl={mediaUrl(playlist.cover, 'playlists/covers')}
                href={ROUTES.playlist(playlist.id)}
                key={playlist.id}
                subtitle={[t('content.kinds.playlist'), playlist.user?.username]
                  .filter(Boolean)
                  .join(' · ')}
                title={playlist.title}
              />
            ))}
      </CardGrid>
    </section>
  )
}
