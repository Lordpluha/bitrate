import type { LibraryItem } from '@/widgets/library-panel/useLibraryItems'

/** `recent` keeps the library's own order: own playlists, then saved playlists and albums. */
export type LibrarySort = 'recent' | 'alphabetical'

export type LibraryArrangement = {
  query: string
  sort: LibrarySort
  /** Only playlists or only albums; every item when omitted. */
  kind?: LibraryItem['kind']
}

const collator = new Intl.Collator(undefined, { sensitivity: 'base' })

/** The items a library tab shows for its filter text and sort order. */
export const arrangeLibrary = (
  items: readonly LibraryItem[],
  { query, sort, kind }: LibraryArrangement,
): LibraryItem[] => {
  const needle = query.trim().toLocaleLowerCase()
  const shown = items.filter(
    (item) =>
      (kind === undefined || item.kind === kind) &&
      (!needle || item.title.toLocaleLowerCase().includes(needle)),
  )
  return sort === 'alphabetical' ? shown.sort((a, b) => collator.compare(a.title, b.title)) : shown
}
