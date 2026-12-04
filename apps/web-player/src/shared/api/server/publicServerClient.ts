import 'server-only'

import type { ApiPaths } from '@bitrate/contracts'
import createClient from 'openapi-fetch'

/**
 * Server reads of public data. Unlike `ServerApi` it never forwards the visitor's cookies, so
 * one cached answer serves everybody.
 */
export const publicServerClient = createClient<ApiPaths>({
  baseUrl: process.env.API_URL,
})
