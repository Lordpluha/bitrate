import { AppLink } from '../AppLink'

export type SectionHeaderProps = {
  title: string
  /** A screen with the whole list; the "Show all" link appears only with it. */
  href?: string
  showAllLabel?: string
}

/** The design's `Section Header`: a 22 px heading and an optional "Show all". */
export const SectionHeader = ({ title, href, showAllLabel }: SectionHeaderProps) => (
  <div className="flex items-baseline justify-between gap-3">
    <h2 className="font-display font-semibold text-[22px] text-foreground">{title}</h2>
    {href && showAllLabel && (
      <AppLink
        className="font-semibold text-[13px] text-muted-foreground hover:text-foreground"
        href={href}
      >
        {showAllLabel}
      </AppLink>
    )}
  </div>
)
