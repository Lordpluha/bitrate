import { NextResponse } from 'next/server'
import { probeService } from './probeService'

/** Where the server reaches the artist portal; inside Docker that is the `web-artists` service. */
const DEFAULT_ARTISTS_URL = 'http://localhost:3002'
/** The landing polls once a minute, so a slow portal must not hold the answer for long. */
const ARTISTS_TIMEOUT_MS = 3000

export const dynamic = 'force-dynamic'

/** Whether the artist portal's server answers its home page. */
const probeArtists = async () => {
  const url = process.env.WEB_ARTISTS_URL ?? DEFAULT_ARTISTS_URL
  try {
    const res = await fetch(url, {
      cache: 'no-store',
      redirect: 'manual',
      signal: AbortSignal.timeout(ARTISTS_TIMEOUT_MS),
    })
    /* a redirect (to login, to the locale) is the portal answering too */
    return res.status < 500 ? 'ok' : 'down'
  } catch {
    return 'down'
  }
}

/**
 * Frontend health for the landing's status panel. Answering at all proves the web player is up;
 * the other services live on other origins, so the server checks them on the page's behalf. The
 * support chat counts as up when it serves the manifest the web apps load it from. nginx answers
 * `/health` itself, which is why this is not that path.
 */
export const GET = async () => {
  const [webArtists, supportChat, notifications] = await Promise.all([
    probeArtists(),
    probeService({
      origin: process.env.SUPPORT_CHAT_URL,
      path: '/mfecp/manifest.json',
    }),
    probeService({
      origin: process.env.NOTIFICATIONS_SERVICE_URL,
      path: '/health/ready',
    }),
  ])
  return NextResponse.json(
    { webArtists, supportChat, notifications },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
