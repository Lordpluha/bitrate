import { ROUTES } from './routes'

/** Artists and albums have two pages: one in the player and one anybody can open. */
const PUBLIC_PAGE = /^\/(?:artist|album)\/[^/]+$/

/** The public page of a player artist or album path; null for any other path. */
export const toPublicCatalogPath = (pathname: string) => {
  if (!pathname.startsWith(`${ROUTES.main}/`)) return null
  const path = pathname.slice(ROUTES.main.length)
  return PUBLIC_PAGE.test(path) ? path : null
}

/** The player page of a public artist or album path; null for any other path. */
export const toPlayerCatalogPath = (pathname: string) =>
  PUBLIC_PAGE.test(pathname) ? `${ROUTES.main}${pathname}` : null
