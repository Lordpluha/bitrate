import { useLocation, useNavigate } from '@tanstack/react-router'
import { Search } from 'lucide-react'
import { type ChangeEvent, useEffect, useState } from 'react'
import { ROUTES } from '@/shared/config/routes'
import { useT } from '@/shared/i18n/useT'

/** Wait this long after the last keystroke before searching, so typing stays smooth. */
const SEARCH_DEBOUNCE_MS = 250

const searchHref = (query: string) =>
  query ? `${ROUTES.search}?q=${encodeURIComponent(query)}` : ROUTES.search

/**
 * The header search. Typing opens the search screen with the query in its address, so Back
 * returns to the previous results; the field follows the address when it changes elsewhere.
 */
export const TopSearch = () => {
  const t = useT()
  const navigate = useNavigate()
  const { pathname, searchStr } = useLocation()
  const onSearchScreen = pathname === ROUTES.search
  const addressQuery = onSearchScreen ? (new URLSearchParams(searchStr).get('q') ?? '') : ''
  const [value, setValue] = useState(addressQuery)

  useEffect(() => setValue(addressQuery), [addressQuery])

  useEffect(() => {
    if (value === addressQuery || (!value && !onSearchScreen)) return
    const timer = setTimeout(
      () => void navigate({ href: searchHref(value.trim()), replace: onSearchScreen }),
      SEARCH_DEBOUNCE_MS,
    )
    return () => clearTimeout(timer)
  }, [value, addressQuery, onSearchScreen, navigate])

  return (
    <label className="flex h-9 w-[420px] items-center gap-2.5 rounded-xl border border-border bg-background px-3.5 focus-within:border-ring">
      <Search aria-hidden="true" className="size-4 text-muted-foreground" />
      <input
        aria-label={t('shell.nav.search')}
        className="w-full bg-transparent text-foreground text-sm outline-none placeholder:text-muted-foreground"
        onChange={(event: ChangeEvent<HTMLInputElement>) => setValue(event.target.value)}
        placeholder={t('shell.searchPlaceholder')}
        type="search"
        value={value}
      />
    </label>
  )
}
