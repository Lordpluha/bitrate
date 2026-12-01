import { createRouter } from '@tanstack/react-router'
import { authScreens } from './authScreens'
import { entityScreens } from './entityScreens'
import { indexRoute } from './indexRoute'
import { mainRoute } from './mainRoute'
import { rootRoute } from './rootRoute'
import { shellScreens } from './shellScreens'

const routeTree = rootRoute.addChildren([
  indexRoute,
  ...authScreens,
  mainRoute.addChildren([...shellScreens, ...entityScreens]),
])

/** The renderer's router; screens fetch their own data, so routes only guard and redirect. */
export const router = createRouter({
  routeTree,
  defaultPreload: false,
  scrollRestoration: true,
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
