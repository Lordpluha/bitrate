import { refreshSession } from './refreshSession'
import { notifySessionExpired } from './sessionExpiry'

export type RawRequestInput = {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE'
  /** Already encoded, e.g. `/api/v1/albums/${encodeURIComponent(id)}`. */
  path: string
  body?: unknown
}

const send = ({ method, path, body }: RawRequestInput) =>
  fetch(path, {
    method,
    credentials: 'include',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

/**
 * A call to an endpoint whose OpenAPI entry is incomplete (no path parameters or request body
 * declared), so the typed client cannot express it. Same session handling as the client: one
 * refresh and replay on a 401, then the app is told the session expired. Callers validate the
 * answer with a schema, as for every other call.
 */
export const rawRequest = async (input: RawRequestInput) => {
  const response = await send(input)
  if (response.status !== 401) return response
  if (await refreshSession()) return send(input)
  notifySessionExpired()
  return response
}
