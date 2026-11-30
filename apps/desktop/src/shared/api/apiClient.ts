import type { ApiPaths } from '@bitrate/contracts'
import createClient from 'openapi-fetch'
import { sessionRefreshMiddleware } from './sessionRefreshMiddleware'

/**
 * The typed API client. The base URL is the renderer's own origin: the dev server (dev) or the
 * native loopback server (release) forwards `/api` to the API, which keeps the HttpOnly session
 * cookies first-party.
 */
export const apiClient = createClient<ApiPaths>({
  baseUrl: '',
  credentials: 'include',
})

apiClient.use(sessionRefreshMiddleware)
