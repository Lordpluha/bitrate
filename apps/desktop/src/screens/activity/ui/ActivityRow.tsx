import { Button } from '@bitrate/ui-react'
import { Play } from 'lucide-react'
import { usePlayCollection } from '@/features/play-collection/usePlayCollection'
import type { Activity } from '@/shared/api/schemas/social'
import { ROUTES } from '@/shared/config/routes'
import { formatRelativeTime } from '@/shared/i18n/formatRelativeTime'
import { useLanguageStore } from '@/shared/i18n/useLanguageStore'
import { useT } from '@/shared/i18n/useT'
import { mediaUrl } from '@/shared/lib/mediaUrl'
import { AppLink } from '@/shared/ui/AppLink'
import { Cover } from '@/shared/ui/Cover'
import { UserAvatar } from '@/shared/ui/UserAvatar'

export type ActivityRowProps = {
  activity: Activity
}

/** The design's activity row: who listened to what, when, and Play. */
export const ActivityRow = ({ activity }: ActivityRowProps) => {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const { user, track, listenedAt } = activity
  const player = usePlayCollection({
    context: { kind: 'other', id: `activity:${user.id}`, name: user.username },
    tracks: [track],
  })

  return (
    <li className="flex items-center gap-4 border-border border-b py-3 last:border-b-0">
      <AppLink href={ROUTES.user(user.username)}>
        <UserAvatar avatar={user.avatar} className="size-10" username={user.username} />
      </AppLink>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-muted-foreground text-sm">
          {t('social.activity.listened', { name: user.username })}
        </span>
        <span className="truncate font-semibold text-foreground text-sm">{track.title}</span>
        <time className="text-muted-foreground text-xs" dateTime={listenedAt}>
          {formatRelativeTime(listenedAt, new Date(), language)}
        </time>
      </div>
      <Cover className="size-12" src={mediaUrl(track.cover, 'tracks/covers')} />
      <Button onClick={() => void player.playFrom(0)} size="sm" variant="secondary">
        <Play aria-hidden="true" className="size-4" />
        {t('content.play')}
        <span className="sr-only">{track.title}</span>
      </Button>
    </li>
  )
}
