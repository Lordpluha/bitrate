import type { ReactNode } from 'react'
import { useT } from '@/shared/i18n/useT'
import { AppLink } from '@/shared/ui/AppLink'

export type ProfileTileProps = {
  title: string
  /** "Only visible to you", "Artists you follow". */
  subtitle?: string
  /** The screen with the whole list; "Show all" appears only with it. */
  href?: string
  children: ReactNode
}

/** A bento tile of the profile: a titled card with an optional Show all. */
export const ProfileTile = ({ title, subtitle, href, children }: ProfileTileProps) => {
  const t = useT()

  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col">
          <h2 className="font-display font-semibold text-foreground text-lg">{title}</h2>
          {subtitle && <p className="text-muted-foreground text-xs">{subtitle}</p>}
        </div>
        {href && (
          <AppLink className="font-semibold text-accent text-xs hover:underline" href={href}>
            {t('social.profile.showAll')}
          </AppLink>
        )}
      </div>
      {children}
    </section>
  )
}
