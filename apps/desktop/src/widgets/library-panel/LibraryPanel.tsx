import { cn } from '@bitrate/ui-react'
import { Clock, Heart, Home, Library, Maximize2, Minimize2, Search } from 'lucide-react'
import { ROUTES } from '@/shared/config/routes'
import { useT } from '@/shared/i18n/useT'
import { IconButton } from '@/shared/ui/IconButton'
import { useShellLayoutStore } from '../shell/useShellLayoutStore'
import { LibraryList } from './LibraryList'
import { NavItem } from './NavItem'

/** The design's `Shell/Library Panel` (224 px) and, collapsed, `Library Panel Mini` (72 px). */
export const LibraryPanel = () => {
  const t = useT()
  const collapsed = useShellLayoutStore((state) => state.libraryCollapsed)
  const toggle = useShellLayoutStore((state) => state.toggleLibrary)
  const nav = [
    { icon: Home, label: t('shell.nav.home'), href: ROUTES.home },
    { icon: Search, label: t('shell.nav.search'), href: ROUTES.search },
    { icon: Heart, label: t('shell.nav.likedSongs'), href: ROUTES.likedSongs },
    { icon: Clock, label: t('shell.nav.recents'), href: ROUTES.recents },
  ]

  return (
    <nav
      aria-label={t('shell.library')}
      className={cn(
        'flex h-full flex-col gap-4 overflow-y-auto border-border border-r py-[22px]',
        collapsed ? 'w-[72px] items-center' : 'w-[224px] px-[18px]',
      )}
    >
      <div className={cn('flex items-center', collapsed ? 'flex-col gap-3' : 'justify-between')}>
        <span className="flex items-center gap-2.5">
          <Library aria-hidden="true" className="size-5 text-accent" />
          {!collapsed && (
            <span className="font-semibold text-[17px] text-foreground">{t('shell.library')}</span>
          )}
        </span>
        <IconButton
          icon={collapsed ? Maximize2 : Minimize2}
          label={collapsed ? t('shell.expandLibrary') : t('shell.collapseLibrary')}
          onClick={toggle}
          tone="accent"
        />
      </div>
      <div className={cn('flex flex-col', collapsed ? 'items-center gap-1.5' : 'gap-1')}>
        {nav.map((item) => (
          <NavItem compact={collapsed} key={item.href} {...item} />
        ))}
      </div>
      <hr className={cn('border-border', collapsed ? 'w-8' : 'w-full')} />
      {!collapsed && (
        <h2 className="font-sans text-[10px] text-muted-foreground uppercase tracking-[0.24em]">
          {t('shell.playlists')}
        </h2>
      )}
      <LibraryList compact={collapsed} />
    </nav>
  )
}
