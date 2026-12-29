/** The landing polls once a minute, so a slow service must not hold the answer for long. */
const PROBE_TIMEOUT_MS = 3000

/** What a probed service looks like from the web player's server. */
export type ProbeResult = 'ok' | 'degraded' | 'down'

type ProbeServiceInput = {
  /** The service's internal origin; unset where the deployment does not run it. */
  origin: string | undefined
  /** A path that answers 2xx only when the service can do its job. */
  path: string
}

/**
 * Probes a service: 2xx is ok, any other answer is degraded, no answer is down. A service without
 * an address is not probed and yields `undefined`, which JSON leaves out of the report.
 */
export const probeService = async ({
  origin,
  path,
}: ProbeServiceInput): Promise<ProbeResult | undefined> => {
  if (!origin) return undefined
  try {
    const res = await fetch(`${origin}${path}`, {
      cache: 'no-store',
      redirect: 'manual',
      signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
    })
    return res.ok ? 'ok' : 'degraded'
  } catch {
    return 'down'
  }
}
