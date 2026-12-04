type CollectPagesInput<Item> = {
  /** Stops here even when the API has more. */
  maxItems: number
  /** Reads the page with this 1-based number. */
  readPage: (page: number) => Promise<{ data: Item[]; total: number }>
}

/** Every item of a paginated list, read page by page. */
export const collectPages = async <Item>({
  maxItems,
  readPage,
}: CollectPagesInput<Item>) => {
  const items: Item[] = []
  for (let page = 1; items.length < maxItems; page += 1) {
    const { data, total } = await readPage(page)
    items.push(...data)
    if (data.length === 0 || items.length >= total) break
  }
  return items.slice(0, maxItems)
}
