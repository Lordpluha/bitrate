import { createRouter, isRedirect } from '@tanstack/react-router'
import { describe, expect, it, vi } from 'vitest'
import { ROUTES } from '@/shared/config/routes'
import { indexRoute } from './indexRoute'
import { rootRoute } from './rootRoute'

vi.mock('@/screens/not-found/NotFoundScreen', () => ({ NotFoundScreen: () => null }))
vi.mock('./RouteError', () => ({ RouteError: () => null }))

type BeforeLoad = NonNullable<typeof indexRoute.options.beforeLoad>
type BeforeLoadContext = NonNullable<Parameters<BeforeLoad>[0]>

/** Runs a guard and returns the options of the redirect it threw. */
const redirectOf = async (run: () => unknown) => {
  try {
    await run()
  } catch (error) {
    if (isRedirect(error)) return error.options
    throw error
  }
  throw new Error('expected a redirect')
}

describe('indexRoute', () => {
  it('is the route the window opens on', () => {
    const router = createRouter({ routeTree: rootRoute.addChildren([indexRoute]) })
    const [branch, , found] = router.getMatchedRoutes('/')
    expect(found).toBe(indexRoute)
    expect(branch).toContain(rootRoute)
  })

  it('redirects straight to the player home, replacing the history entry', async () => {
    const { beforeLoad } = indexRoute.options
    expect(beforeLoad).toBeDefined()
    const options = await redirectOf(() => beforeLoad?.({} as BeforeLoadContext))
    expect(options).toMatchObject({ href: ROUTES.home, replace: true })
  })
})
