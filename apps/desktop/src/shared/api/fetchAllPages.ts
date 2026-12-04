import type { Page } from './schemas/common'

/** Page size for lists the app needs whole (likes, follows, a discography). */
export const ALL_PAGES_LIMIT = 100

/** Upper bound on pages, so a misbehaving `total` cannot loop forever. */
const MAX_PAGES = 50

/** Every item of a paginated list, fetching page after page until `total` is reached. */
export const fetchAllPages = async <TItem>(
  fetchPage: (page: number) => Promise<Page<TItem>>,
): Promise<TItem[]> => {
  const items: TItem[] = []
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const { data, total } = await fetchPage(page)
    items.push(...data)
    if (data.length === 0 || items.length >= total) break
  }
  return items
}
