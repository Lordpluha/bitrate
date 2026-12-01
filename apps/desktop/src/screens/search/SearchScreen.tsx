import { useLocation } from '@tanstack/react-router'
import { BrowseAll } from './ui/BrowseAll'
import { CategoryView } from './ui/CategoryView'
import { SearchResults } from './ui/SearchResults'

/**
 * `Search`: genres to browse while the header search is empty, the results for `?q=` once the
 * listener types, and a genre's playlists for `?category=`.
 */
export const SearchScreen = () => {
  const searchStr = useLocation({ select: (location) => location.searchStr })
  const params = new URLSearchParams(searchStr)
  const query = params.get('q')?.trim() ?? ''
  const category = params.get('category') ?? ''

  if (category) return <CategoryView key={category} slug={category} />
  if (query) return <SearchResults query={query} />
  return <BrowseAll />
}
