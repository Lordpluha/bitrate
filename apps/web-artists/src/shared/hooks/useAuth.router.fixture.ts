import { vi } from 'vitest'

export interface TestArtist {
  id: string
  name: string
}

interface Location {
  pathname: string
}

interface LocationOptions {
  select?: (location: Location) => string
}

interface MatchOptions {
  from?: string
  shouldThrow?: boolean
}

/** What the mocked TanStack Router reports for the current page. */
export const routerState: {
  pathname: string
  dashboardArtist: TestArtist | null
} = { pathname: '/legal/terms', dashboardArtist: null }

export const router = {
  navigate: vi.fn(),
  clearCache: vi.fn(),
  invalidate: vi.fn(),
}

/** Behaves like TanStack Router: `useMatch` throws without a match unless told not to. */
export const routerModule = {
  useRouter: () => router,
  useLocation: ({ select }: LocationOptions) => {
    const location = { pathname: routerState.pathname }
    return select ? select(location) : location
  },
  useMatch: ({ from, shouldThrow = true }: MatchOptions) => {
    const artist = routerState.dashboardArtist
    const match =
      from === '/dashboard' && artist ? { context: { artist } } : undefined
    if (!match && shouldThrow) throw new Error('Invariant failed: no match')
    return match
  },
}

export function resetRouter(pathname: string, artist: TestArtist | null) {
  routerState.pathname = pathname
  routerState.dashboardArtist = artist
  router.navigate.mockReset()
  router.clearCache.mockReset()
  router.invalidate.mockReset()
}
