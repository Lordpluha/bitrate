import { cn } from '@bitrate/ui-react'
import { useLocation } from '@tanstack/react-router'
import type { LucideIcon } from 'lucide-react'
import { AppLink } from '@/shared/ui/AppLink'

export type NavItemProps = {
  icon: LucideIcon
  label: string
  href: string
  /** Icon only, for the collapsed library. */
  compact?: boolean
}

/** A library navigation row; the current screen's row is the design's `Sidebar Item/Active`. */
export const NavItem = ({ icon: Icon, label, href, compact = false }: NavItemProps) => {
  const pathname = useLocation({ select: (location) => location.pathname })
  const active = pathname === href || pathname === `${href}/`

  return (
    <AppLink
      aria-current={active ? 'page' : undefined}
      aria-label={compact ? label : undefined}
      className={cn(
        'flex h-[37px] items-center gap-3 rounded-[7px] border text-sm transition-colors',
        compact ? 'w-10 justify-center' : 'px-3',
        active
          ? 'border-ring bg-muted font-semibold text-foreground'
          : 'border-transparent text-muted-foreground hover:bg-surface-hover hover:text-foreground',
      )}
      href={href}
      title={compact ? label : undefined}
    >
      <Icon aria-hidden="true" className={cn('size-[18px]', active && 'text-accent')} />
      {!compact && label}
    </AppLink>
  )
}
