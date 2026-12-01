import { Input } from '@bitrate/ui-react'
import type { ChangeEvent } from 'react'
import { useT } from '@/shared/i18n/useT'
import type { LibrarySort } from '../model/arrangeLibrary'

export type LibraryToolbarProps = {
  query: string
  onQueryChange: (query: string) => void
  sort: LibrarySort
  onSortChange: (sort: LibrarySort) => void
}

const isLibrarySort = (value: string): value is LibrarySort =>
  value === 'recent' || value === 'alphabetical'

/** The design's filter field and sort menu above the library grid. */
export const LibraryToolbar = ({
  query,
  onQueryChange,
  sort,
  onSortChange,
}: LibraryToolbarProps) => {
  const t = useT()

  return (
    <div className="flex items-center justify-between gap-4">
      <Input
        aria-label={t('library.filter')}
        className="h-9 max-w-[260px]"
        onChange={(event: ChangeEvent<HTMLInputElement>) => onQueryChange(event.target.value)}
        placeholder={t('library.filter')}
        type="search"
        value={query}
      />
      <select
        aria-label={t('library.sort.label')}
        className="h-9 rounded-md border border-border bg-card px-3 text-foreground text-sm"
        onChange={(event: ChangeEvent<HTMLSelectElement>) => {
          if (isLibrarySort(event.target.value)) onSortChange(event.target.value)
        }}
        value={sort}
      >
        <option value="recent">{t('library.sort.recent')}</option>
        <option value="alphabetical">{t('library.sort.alphabetical')}</option>
      </select>
    </div>
  )
}
