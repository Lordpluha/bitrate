import { createRouter } from '@tanstack/react-router'
import { indexRoute } from './indexRoute'
import { mainRoute } from './mainRoute'
import { rootRoute } from './rootRoute'

const routeTree = rootRoute.addChildren([indexRoute, mainRoute])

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
