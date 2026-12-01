import { cn } from '@bitrate/ui-react'
import { useT } from '@/shared/i18n/useT'

/** The library's sections, in the design's order. */
export const LIBRARY_TABS = ['playlists', 'liked', 'albums', 'history'] as const

export type LibraryTab = (typeof LIBRARY_TABS)[number]

export type LibraryTabsProps = {
  value: LibraryTab
  onChange: (tab: LibraryTab) => void
}

/** The design's section switcher: Playlists, Liked tracks, Albums, History. */
export const LibraryTabs = ({ value, onChange }: LibraryTabsProps) => {
  const t = useT()

  return (
    <fieldset className="flex gap-1">
      <legend className="sr-only">{t('library.tabs.label')}</legend>
      {LIBRARY_TABS.map((tab) => (
        <button
          aria-pressed={value === tab}
          className={cn(
            'h-8 rounded-md px-3 font-semibold text-[13px] transition-colors',
            value === tab
              ? 'bg-muted text-foreground'
              : 'text-muted-foreground hover:text-foreground',
          )}
          key={tab}
          onClick={() => onChange(tab)}
          type="button"
        >
          {t(`library.tabs.${tab}`)}
        </button>
      ))}
    </fieldset>
  )
}
