import { useEffect, useState } from 'react'

export type LoadMoreInput = {
  hasNextPage: boolean
  isFetchingNextPage: boolean
  fetchNextPage: () => unknown
}

/** Start loading a little before the end of the list comes into view. */
const ROOT_MARGIN = '400px'

/**
 * Infinite scroll: returns a ref for an element after the last item; when it nears the
 * viewport, the next page is fetched (once at a time, and only while there is one).
 */
export const useLoadMore = ({ hasNextPage, isFetchingNextPage, fetchNextPage }: LoadMoreInput) => {
  const [sentinel, setSentinel] = useState<HTMLElement | null>(null)

  useEffect(() => {
    if (!sentinel || !hasNextPage || isFetchingNextPage) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void fetchNextPage()
      },
      { rootMargin: ROOT_MARGIN },
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [sentinel, hasNextPage, isFetchingNextPage, fetchNextPage])

  return setSentinel
}
