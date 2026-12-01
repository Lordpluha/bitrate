import { SEARCH_TYPES, type SearchType } from '@/shared/api/schemas/search'
import { useT } from '@/shared/i18n/useT'
import { FilterChip } from '@/shared/ui/FilterChip'

export type SearchFiltersProps = {
  /** The one kind shown, or `null` for the overview of all four. */
  value: SearchType | null
  onChange: (type: SearchType | null) => void
}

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
        <FilterChip active={value === type} key={type ?? 'all'} onClick={() => onChange(type)}>
          {label}
        </FilterChip>
      ))}
    </fieldset>
  )
}
