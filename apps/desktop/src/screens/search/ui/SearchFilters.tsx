import { cn } from '@bitrate/ui-react'
import { SEARCH_TYPES, type SearchType } from '@/shared/api/schemas/search'
import { useT } from '@/shared/i18n/useT'

export type SearchFiltersProps = {
  /** The one kind shown, or `null` for the overview of all four. */
  value: SearchType | null
  onChange: (type: SearchType | null) => void
}

const chipClass = (active: boolean) =>
  cn(
    'h-8 rounded-full px-3.5 font-semibold text-[13px] transition-colors',
    active
      ? 'bg-primary text-primary-foreground'
      : 'border border-border text-foreground hover:bg-surface-hover',
  )

/** The design's filter chips: All, Songs, Artists, Albums, Playlists. */
export const SearchFilters = ({ value, onChange }: SearchFiltersProps) => {
  const t = useT()
  const options: { type: SearchType | null; label: string }[] = [
    { type: null, label: t('search.all') },
    ...SEARCH_TYPES.map((type) => ({ type, label: t(`search.types.${type}`) })),
  ]

  return (
    <fieldset className="flex flex-wrap gap-2">
      <legend className="sr-only">{t('search.filters')}</legend>
      {options.map(({ type, label }) => (
        <button
          aria-pressed={value === type}
          className={chipClass(value === type)}
          key={type ?? 'all'}
          onClick={() => onChange(type)}
          type="button"
        >
          {label}
        </button>
      ))}
    </fieldset>
  )
}
