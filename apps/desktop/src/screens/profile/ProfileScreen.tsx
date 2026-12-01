import { Button } from '@bitrate/ui-react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Pencil, Settings, UserRound } from 'lucide-react'
import { followedArtistsQuery } from '@/entities/artist/api/followedArtistsQuery'
import { topArtistsQuery } from '@/entities/discovery/api/topArtistsQuery'
import { topTracksQuery } from '@/entities/discovery/api/topTracksQuery'
import { myPlaylistsQuery } from '@/entities/playlist/api/myPlaylistsQuery'
import { useSessionUser } from '@/entities/session/model/useSessionUser'
import { followingUsersQuery } from '@/entities/social/api/followingUsersQuery'
import { ROUTES } from '@/shared/config/routes'
import { useT } from '@/shared/i18n/useT'
import { StateMessage } from '@/shared/ui/StateMessage'
import { PlaylistCards } from '@/shared/ui/content/PlaylistCards'
import { ProfileHeader } from '@/widgets/profile-header/ProfileHeader'
import { FollowingTiles } from './ui/FollowingTiles'
import { ListeningTiles } from './ui/ListeningTiles'
import { ProfileTile } from './ui/ProfileTile'

/**
 * `Profile`: the listener's own page — this month's top artists and tracks, their playlists,
 * and who they follow, as bento tiles. Each tile loads on its own and is left out while empty.
 */
export const ProfileScreen = () => {
  const t = useT()
  const navigate = useNavigate()
  const me = useSessionUser()
  const topArtists = useQuery(topArtistsQuery('short'))
  const topTracks = useQuery(topTracksQuery('short'))
  const ownPlaylists = useQuery(myPlaylistsQuery)
  const following = useQuery(followedArtistsQuery)
  const followingPeople = useQuery(followingUsersQuery)
  const queries = [topArtists, topTracks, ownPlaylists, following, followingPeople]
  const artists = topArtists.data ?? []
  const tracks = topTracks.data ?? []
  const playlists = ownPlaylists.data ?? []
  const followedArtists = following.data ?? []
  const people = followingPeople.data ?? []
  /* "Nothing yet" only once every tile has answered, so it never flashes while loading. */
  const nothingYet =
    queries.every((query) => !query.isPending) &&
    [artists, tracks, playlists, followedArtists, people].every((list) => list.length === 0)

  if (!me) return null

  return (
    <div className="flex flex-col gap-8 p-8">
      <ProfileHeader
        actions={
          <>
            <Button
              onClick={() => void navigate({ href: ROUTES.settings })}
              size="sm"
              variant="outline"
            >
              <Pencil aria-hidden="true" className="size-4" />
              {t('social.profile.edit')}
            </Button>
            <Button
              aria-label={t('social.profile.settings')}
              onClick={() => void navigate({ href: ROUTES.settings })}
              size="sm"
              variant="outline"
            >
              <Settings aria-hidden="true" className="size-4" />
            </Button>
          </>
        }
        user={{ id: me.id, username: me.username, avatar: me.avatar, description: me.description }}
      />
      {nothingYet ? (
        <StateMessage
          description={t('social.profile.emptyDescription')}
          icon={UserRound}
          title={t('social.profile.emptyTitle')}
        />
      ) : (
        <div className="grid grid-cols-[minmax(0,2fr)_minmax(260px,1fr)] items-start gap-5">
          <div className="flex min-w-0 flex-col gap-5">
            <ListeningTiles artists={artists} tracks={tracks} />
            {playlists.length > 0 && (
              <ProfileTile href={ROUTES.library} title={t('social.profile.yourPlaylists')}>
                <PlaylistCards playlists={playlists} singleRow />
              </ProfileTile>
            )}
          </div>
          <div className="flex min-w-0 flex-col gap-5">
            <FollowingTiles artists={followedArtists} people={people} />
          </div>
        </div>
      )}
    </div>
  )
}
