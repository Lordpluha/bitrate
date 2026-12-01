import { Button } from '@bitrate/ui-react'
import { useArtistFollow } from '@/entities/artist/api/useArtistFollow'
import { useT } from '@/shared/i18n/useT'

export type FollowButtonProps = {
  artistId: string
}

/** The design's `Follow` / `Following` toggle on the artist page. */
export const FollowButton = ({ artistId }: FollowButtonProps) => {
  const t = useT()
  const follow = useArtistFollow(artistId)

  return (
    <Button
      aria-pressed={follow.isFollowing}
      disabled={follow.isPending}
      onClick={follow.toggle}
      size="sm"
      variant="outline"
    >
      {follow.isFollowing ? t('content.artist.following') : t('content.artist.follow')}
    </Button>
  )
}
