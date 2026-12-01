import type { Artist, Track } from '@/shared/api/schemas/catalog'
import { ROUTES } from '@/shared/config/routes'
import { useFormatNumber } from '@/shared/i18n/useFormatNumber'
import { useT } from '@/shared/i18n/useT'
import { mediaUrl } from '@/shared/lib/mediaUrl'
import { AppLink } from '@/shared/ui/AppLink'
import { Cover } from '@/shared/ui/Cover'
import { usePlayCollection } from '@/features/play-collection/usePlayCollection'
import { TrackTable } from '@/widgets/track-table/TrackTable'

export type StatsContentProps = {
  range: string
  tracks: readonly Track[]
  artists: readonly Artist[]
}

/** Top tracks (playable) beside top artists with their play counts, as two bento tiles. */
export const StatsContent = ({ range, tracks, artists }: StatsContentProps) => {
  const t = useT()
  const formatNumber = useFormatNumber()
  const player = usePlayCollection({
    context: { kind: 'other', id: `stats:${range}`, name: t('social.stats.topTracks') },
    tracks,
  })

  return (
    <div className="grid grid-cols-[minmax(0,2fr)_minmax(260px,1fr)] items-start gap-5">
      <section className="flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-card p-5">
        <h2 className="font-display font-semibold text-foreground text-lg">
          {t('social.stats.topTracks')}
        </h2>
        <TrackTable album="lookup" player={player} tracks={tracks} />
      </section>
      <section className="flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-card p-5">
        <h2 className="font-display font-semibold text-foreground text-lg">
          {t('social.stats.topArtists')}
        </h2>
        <ol className="flex flex-col">
          {artists.map((artist) => (
            <li key={artist.id}>
              <AppLink
                className="flex items-center gap-3 rounded-md p-1.5 hover:bg-surface-hover"
                href={ROUTES.artist(artist.username)}
              >
                <Cover className="size-10" round src={mediaUrl(artist.avatar, 'artists/avatars')} />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate font-semibold text-foreground text-sm">
                    {artist.username}
                  </span>
                  {artist.plays !== undefined && (
                    <span className="text-muted-foreground text-xs">
                      {t('social.stats.plays', { count: formatNumber(artist.plays) })}
                    </span>
                  )}
                </span>
              </AppLink>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
