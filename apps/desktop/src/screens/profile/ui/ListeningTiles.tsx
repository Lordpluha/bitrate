import type { Artist, Track } from '@/shared/api/schemas/catalog'
import { ROUTES } from '@/shared/config/routes'
import { useT } from '@/shared/i18n/useT'
import { mediaUrl } from '@/shared/lib/mediaUrl'
import { CardGrid } from '@/shared/ui/content/CardGrid'
import { MediaCard } from '@/shared/ui/content/MediaCard'
import { usePlayCollection } from '@/features/play-collection/usePlayCollection'
import { TrackTable } from '@/widgets/track-table/TrackTable'
import { ProfileTile } from './ProfileTile'

export type ListeningTilesProps = {
  artists: readonly Artist[]
  tracks: readonly Track[]
}

/** How many top tracks the profile lists; Stats has the rest. */
const TOP_TRACKS_SHOWN = 4

/** `Top artists this month` and `Top tracks this month`, each left out while empty. */
export const ListeningTiles = ({ artists, tracks }: ListeningTilesProps) => {
  const t = useT()
  const shown = tracks.slice(0, TOP_TRACKS_SHOWN)
  const player = usePlayCollection({
    context: { kind: 'other', id: 'profile:top-tracks', name: t('social.profile.topTracks') },
    tracks: shown,
  })

  return (
    <>
      {artists.length > 0 && (
        <ProfileTile
          href={ROUTES.stats}
          subtitle={t('social.profile.onlyYou')}
          title={t('social.profile.topArtists')}
        >
          <CardGrid singleRow>
            {artists.map((artist) => (
              <MediaCard
                coverUrl={mediaUrl(artist.avatar, 'artists/avatars')}
                href={ROUTES.artist(artist.username)}
                key={artist.id}
                round
                subtitle={t('content.kinds.artist')}
                title={artist.username}
              />
            ))}
          </CardGrid>
        </ProfileTile>
      )}
      {shown.length > 0 && (
        <ProfileTile
          href={ROUTES.stats}
          subtitle={t('social.profile.onlyYou')}
          title={t('social.profile.topTracks')}
        >
          <TrackTable album="lookup" player={player} tracks={shown} />
        </ProfileTile>
      )}
    </>
  )
}
