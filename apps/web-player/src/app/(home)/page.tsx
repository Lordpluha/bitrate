import { SESSION_COOKIE_NAMES } from '@bitrate/contracts'
import { ROUTES } from '@shared/routes'
import { JsonLd } from '@shared/seo'
import { buildEntityMetadata } from '@shared/utils/entityMetadata'
import { getPlatformStats, LandingView } from '@views/LandingView'
import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { siteJsonLd } from './siteJsonLd'

/** Session cookies set by the API; either one means the visitor can reach the player without logging in. */
const SESSION_COOKIES = [
  SESSION_COOKIE_NAMES.user.access,
  SESSION_COOKIE_NAMES.user.refresh,
]

const TITLE = 'Bitrate: free music streaming from independent artists'

export const metadata: Metadata = {
  ...buildEntityMetadata({
    description:
      'Stream independent artists for free, with no ads and no card. Build playlists and see what your friends play, right in your browser.',
    path: ROUTES.landing,
    title: TITLE,
  }),
  /** The brand already opens the title; the template would repeat it. */
  title: { absolute: TITLE },
}

export default async function Page() {
  const jar = await cookies()
  const signedIn = SESSION_COOKIES.some((name) => jar.has(name))
  const stats = await getPlatformStats()
  return (
    <>
      <JsonLd node={siteJsonLd()} />
      <LandingView signedIn={signedIn} stats={stats} />
    </>
  )
}
