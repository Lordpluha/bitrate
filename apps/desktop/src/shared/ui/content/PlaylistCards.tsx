import type { Playlist } from '@/shared/api/schemas/playlist'
import { ROUTES } from '@/shared/config/routes'
import { useT } from '@/shared/i18n/useT'
import { mediaUrl } from '@/shared/lib/mediaUrl'
import { CardGrid } from './CardGrid'
import { MediaCard } from './MediaCard'

export type PlaylistCardsProps = {
  playlists: readonly Playlist[]
  singleRow?: boolean
}

/** Playlists as cards, each marked public or private. */
export const PlaylistCards = ({ playlists, singleRow = false }: PlaylistCardsProps) => {
  const t = useT()

  return (
    <CardGrid singleRow={singleRow}>
      {playlists.map((playlist) => (
        <MediaCard
          coverUrl={mediaUrl(playlist.cover, 'playlists/covers')}
          href={ROUTES.playlist(playlist.id)}
          key={playlist.id}
          subtitle={
            playlist.isPublic === false
              ? t('social.profile.privatePlaylist')
              : t('social.profile.publicPlaylist')
          }
          title={playlist.title}
        />
      ))}
    </CardGrid>
  )
}
