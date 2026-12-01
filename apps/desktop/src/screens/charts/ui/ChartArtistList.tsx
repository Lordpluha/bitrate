import type { Artist } from '@/shared/api/schemas/catalog'
import { ROUTES } from '@/shared/config/routes'
import { useFormatNumber } from '@/shared/i18n/useFormatNumber'
import { useT } from '@/shared/i18n/useT'
import { mediaUrl } from '@/shared/lib/mediaUrl'
import { AppLink } from '@/shared/ui/AppLink'
import { Cover } from '@/shared/ui/Cover'
import { ChartRank } from './ChartRank'

export type ChartArtistListProps = {
  artists: readonly Artist[]
}

/** The ranked artist chart; each row opens the artist. */
export const ChartArtistList = ({ artists }: ChartArtistListProps) => {
  const t = useT()
  const formatCompact = useFormatNumber('compact')

  return (
    <ol className="flex flex-col">
      {artists.map((artist, index) => (
        <li key={artist.id}>
          <AppLink
            className="flex h-14 items-center gap-4 rounded-lg px-2 transition-colors hover:bg-surface-hover"
            href={ROUTES.artist(artist.username)}
          >
            <ChartRank rank={index + 1} />
            <Cover className="size-10" round src={mediaUrl(artist.avatar, 'artists/avatars')} />
            <span className="min-w-0 flex-1 truncate font-semibold text-foreground text-sm">
              {artist.username}
            </span>
            {artist.listeners !== undefined && (
              <span className="text-muted-foreground text-xs">
                {t('content.charts.listeners', { count: formatCompact(artist.listeners) })}
              </span>
            )}
          </AppLink>
        </li>
      ))}
    </ol>
  )
}
