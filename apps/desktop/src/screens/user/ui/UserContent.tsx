import { Button } from '@bitrate/ui-react'
import { useQuery } from '@tanstack/react-query'
import { ListMusic } from 'lucide-react'
import { userPlaylistsQuery } from '@/entities/playlist/api/userPlaylistsQuery'
import { useUserFollow } from '@/entities/social/api/useUserFollow'
import type { PublicUser } from '@/shared/api/schemas/common'
import { useT } from '@/shared/i18n/useT'
import { QueryBoundary } from '@/shared/ui/QueryBoundary'
import { SkeletonLine } from '@/shared/ui/SkeletonLine'
import { StateMessage } from '@/shared/ui/StateMessage'
import { PlaylistCards } from '@/shared/ui/content/PlaylistCards'
import { SectionHeader } from '@/shared/ui/content/SectionHeader'
import { ProfileHeader } from '@/widgets/profile-header/ProfileHeader'

export type UserContentProps = {
  user: PublicUser
}

/** Another listener's profile: who they are, Follow, and their public playlists. */
export const UserContent = ({ user }: UserContentProps) => {
  const t = useT()
  const follow = useUserFollow(user.id)
  const playlists = useQuery(userPlaylistsQuery(user.id))

  return (
    <div className="flex flex-col gap-10 p-8">
      <ProfileHeader
        actions={
          <Button
            aria-pressed={follow.isFollowing}
            disabled={follow.isPending}
            onClick={follow.toggle}
            size="sm"
            variant="outline"
          >
            {follow.isFollowing ? t('social.profile.following') : t('social.profile.follow')}
          </Button>
        }
        user={user}
      />
      <section className="flex flex-col gap-4">
        <SectionHeader title={t('social.profile.publicPlaylists')} />
        <QueryBoundary
          empty={
            <StateMessage
              description={t('social.profile.noPlaylistsDescription', { name: user.username })}
              icon={ListMusic}
              title={t('social.profile.noPlaylistsTitle')}
            />
          }
          isEmpty={(list) => list.length === 0}
          loading={<SkeletonLine className="h-[220px] rounded-[14px]" />}
          query={playlists}
        >
          {(list) => <PlaylistCards playlists={list} />}
        </QueryBoundary>
      </section>
    </div>
  )
}
