/** The in-flight refresh, shared so a burst of 401s triggers one refresh call. */
let inFlight: Promise<boolean> | null = null

/**
 * Renews the session with the refresh cookie. Resolves `true` when the API issued new
 * cookies; concurrent callers share one request.
 */
export const refreshSession = (): Promise<boolean> => {
  inFlight ??= fetch('/api/v1/auth/refresh', { method: 'POST', credentials: 'include' })
    .then((response) => response.ok)
    .catch(() => false)
    .finally(() => {
      inFlight = null
    })
  return inFlight
}
