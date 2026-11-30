import { Avatar, AvatarFallback, AvatarImage, cn } from '@bitrate/ui-react'
import { mediaUrl } from '@/shared/lib/mediaUrl'

export type UserAvatarProps = {
  username: string
  avatar: string | null | undefined
  className?: string
}

/** A listener's picture, or their initial on the accent tint when they have none. */
export const UserAvatar = ({ username, avatar, className }: UserAvatarProps) => {
  const source = mediaUrl(avatar, 'users/avatars')

  return (
    <Avatar className={cn('size-[30px]', className)}>
      {source && <AvatarImage alt="" src={source} />}
      <AvatarFallback className="bg-accent font-semibold text-accent-foreground text-xs uppercase">
        {username.slice(0, 1)}
      </AvatarFallback>
    </Avatar>
  )
}
