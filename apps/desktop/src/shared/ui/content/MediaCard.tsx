import { AppLink } from '../AppLink'
import { Cover } from '../Cover'

export type MediaCardProps = {
  title: string
  subtitle: string
  coverUrl: string | null
  href: string
  /** Round artwork, for artists. */
  round?: boolean
}

/** The design's `Card/Album` · `Card/Playlist` · `Card/Artist`: artwork above title and subtitle. */
export const MediaCard = ({ title, subtitle, coverUrl, href, round = false }: MediaCardProps) => (
  <AppLink
    className="group flex min-w-0 flex-col gap-3 rounded-[14px] border border-border bg-card p-3.5 transition-colors hover:bg-surface-hover"
    href={href}
  >
    <Cover
      className={round ? 'aspect-square w-full' : 'aspect-square w-full rounded-[9px]'}
      round={round}
      src={coverUrl}
    />
    <span className="flex min-w-0 flex-col gap-[3px]">
      <span className="truncate font-semibold text-[13px] text-foreground">{title}</span>
      <span className="truncate text-[11px] text-muted-foreground">{subtitle}</span>
    </span>
  </AppLink>
)
