import { SESSION_COOKIE_NAMES } from '@bitrate/contracts'
import { JsonLd } from '@shared/seo'
import { getPlatformStats, LandingView } from '@views/LandingView'
import { cookies } from 'next/headers'
import { siteJsonLd } from './siteJsonLd'

/** Session cookies set by the API; either one means the visitor can reach the player without logging in. */
const SESSION_COOKIES = [
  SESSION_COOKIE_NAMES.user.access,
  SESSION_COOKIE_NAMES.user.refresh,
]

/** The landing page behind `/`, `/pl` and `/uk`; the URL picks the language (see `_provider`). */
export const LandingRoute = async () => {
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
