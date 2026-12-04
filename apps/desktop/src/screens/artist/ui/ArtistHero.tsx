import { BadgeCheck } from 'lucide-react'
import type { Artist } from '@/shared/api/schemas/catalog'
import { useFormatNumber } from '@/shared/i18n/useFormatNumber'
import { useT } from '@/shared/i18n/useT'
import { mediaUrl } from '@/shared/lib/mediaUrl'

export type ArtistHeroProps = {
  artist: Artist
}

/** The design's artist hero: the background image, verified badge, name and listeners. */
export const ArtistHero = ({ artist }: ArtistHeroProps) => {
  const t = useT()
  const formatNumber = useFormatNumber()
  const background =
    mediaUrl(artist.backgroundImage, 'artists/backgrounds') ??
    mediaUrl(artist.avatar, 'artists/avatars')
  const listeners = artist.monthlyListeners ?? artist.listeners

  return (
    <header className="relative flex h-[320px] flex-col justify-end overflow-hidden rounded-2xl bg-linear-to-br from-gradient-brand-from to-gradient-brand-to p-8">
      {background && (
        <img alt="" className="absolute inset-0 size-full object-cover" src={background} />
      )}
      <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/20 to-transparent" />
      <div className="relative flex flex-col gap-3 text-white">
        {artist.verified && (
          <p className="flex items-center gap-2 font-semibold text-[13px]">
            <BadgeCheck aria-hidden="true" className="size-5 text-sky-400" />
            {t('content.artist.verified')}
          </p>
        )}
        <h1 className="font-display font-semibold text-[72px] leading-none">{artist.username}</h1>
        {listeners !== undefined && (
          <p className="text-sm text-white/85">
            {t('content.artist.listeners', { count: formatNumber(listeners) })}
          </p>
        )}
      </div>
    </header>
  )
}
