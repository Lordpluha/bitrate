/** What the footer pill says about the platform. */
export type ServiceState =
  | 'checking'
  | 'operational'
  | 'degraded'
  | 'unreachable'

/** The parts of a readiness query result the state depends on. */
export type ReadinessResult = {
  isPending: boolean
  isSuccess: boolean
  error: unknown
}

/* A thrown Error (fetch failure, abort, timeout) means the API could not be reached; any other
   error is the API's own "not ready" answer, i.e. it is up but degraded. */
export const serviceStateFrom = ({
  isPending,
  isSuccess,
  error,
}: ReadinessResult): ServiceState => {
  if (isSuccess) return 'operational'
  if (isPending && !error) return 'checking'
  if (
    error instanceof Error ||
    (typeof DOMException !== 'undefined' && error instanceof DOMException)
  )
    return 'unreachable'
  return error ? 'degraded' : 'checking'
}

/** How a service looked when the web player's server asked it. */
export type ProbeReport = 'ok' | 'degraded' | 'down'

/**
 * What the web player's own `/api/health` route reports about the services it can see. A service
 * the deployment does not run is absent.
 */
export type FrontHealthReport = {
  webArtists: 'ok' | 'down'
  supportChat?: ProbeReport
  notifications?: ProbeReport
}

/** A service the health route vouches for: the web player itself or one its server asked. */
export type FrontId = 'web' | 'artists' | 'support' | 'notifications'

/** Where each service the web player's server asked sits in the report. */
export const REPORT_KEY = {
  artists: 'webArtists',
  support: 'supportChat',
  notifications: 'notifications',
} as const satisfies Record<Exclude<FrontId, 'web'>, keyof FrontHealthReport>

const PROBE_STATE: Record<ProbeReport, ServiceState> = {
  ok: 'operational',
  degraded: 'degraded',
  down: 'unreachable',
}

/**
 * A service's state from the web player's health route: the route answering at all means the web
 * player is up; the others are what the web player's server saw when it asked.
 */
export const frontStateFrom = ({
  result,
  report,
  id,
}: {
  result: ReadinessResult
  report: FrontHealthReport | undefined
  id: FrontId
}): ServiceState => {
  const web = serviceStateFrom(result)
  if (id === 'web' || web !== 'operational') return web
  const probe = report?.[REPORT_KEY[id]]
  return probe ? PROBE_STATE[probe] : 'checking'
}

/** The pill's summary of every service: one failing service degrades it, all failing loses it. */
export const overallState = (states: readonly ServiceState[]): ServiceState => {
  const failed = states.filter((s) => s === 'unreachable' || s === 'degraded')
  if (failed.length === 0)
    return states.includes('checking') ? 'checking' : 'operational'
  return failed.length === states.length &&
    states.every((s) => s === 'unreachable')
    ? 'unreachable'
    : 'degraded'
}
