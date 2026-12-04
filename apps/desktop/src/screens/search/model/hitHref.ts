import type { SearchResult, SearchType } from '@/shared/api/schemas/search'
import { ROUTES } from '@/shared/config/routes'

/** The kinds of hit that have a page of their own. */
export type CollectionType = Exclude<SearchType, 'tracks'>

/** The page of an album, artist or playlist hit; an artist hit's title is its username. */
export const collectionHref = (hit: SearchResult, type: CollectionType): string => {
  switch (type) {
    case 'albums':
      return ROUTES.album(hit.id)
    case 'artists':
      return ROUTES.artist(hit.title)
    case 'playlists':
      return ROUTES.playlist(hit.id)
  }
}

/** Where a hit leads; tracks have no page of their own — they play instead. */
export const hitHref = (hit: SearchResult, type: SearchType): string | null =>
  type === 'tracks' ? null : collectionHref(hit, type)
