import type { Artist } from '@/shared/api/schemas/catalog'
import type { PublicUser } from '@/shared/api/schemas/common'
import { ROUTES } from '@/shared/config/routes'
import { useT } from '@/shared/i18n/useT'
import { mediaUrl } from '@/shared/lib/mediaUrl'
import { AppLink } from '@/shared/ui/AppLink'
import { Cover } from '@/shared/ui/Cover'
import { UserAvatar } from '@/shared/ui/UserAvatar'
import { ProfileTile } from './ProfileTile'

export type FollowingTilesProps = {
  artists: readonly Artist[]
  people: readonly PublicUser[]
}

/** How many followed artists and people the side tiles show. */
const SHOWN = 6

/** The side column: `Following artists` and the listeners you follow. */
export const FollowingTiles = ({ artists, people }: FollowingTilesProps) => {
  const t = useT()

  return (
    <>
      {artists.length > 0 && (
        <ProfileTile title={t('social.profile.followingArtists')}>
          <ul className="flex flex-col">
            {artists.slice(0, SHOWN).map((artist) => (
              <li key={artist.id}>
                <AppLink
                  className="flex items-center gap-3 rounded-md p-1.5 hover:bg-surface-hover"
                  href={ROUTES.artist(artist.username)}
                >
                  <Cover className="size-10" src={mediaUrl(artist.avatar, 'artists/avatars')} />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-semibold text-foreground text-sm">
                      {artist.username}
                    </span>
                    <span className="text-muted-foreground text-xs">
                      {t('content.kinds.artist')}
                    </span>
                  </span>
                </AppLink>
              </li>
            ))}
          </ul>
        </ProfileTile>
      )}
      {people.length > 0 && (
        <ProfileTile title={t('social.profile.followingPeople')}>
          <ul className="flex flex-wrap gap-4">
            {people.slice(0, SHOWN).map((user) => (
              <li key={user.id}>
                <AppLink
                  className="flex w-14 flex-col items-center gap-1"
                  href={ROUTES.user(user.username)}
                >
                  <UserAvatar avatar={user.avatar} className="size-12" username={user.username} />
                  <span className="w-full truncate text-center text-foreground text-xs">
                    {user.username}
                  </span>
                </AppLink>
              </li>
            ))}
          </ul>
        </ProfileTile>
      )}
    </>
  )
}
