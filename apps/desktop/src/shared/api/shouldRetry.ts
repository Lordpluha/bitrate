import { ApiError } from './ApiError'

/** How many times a failed query is retried when the failure may be transient. */
const MAX_RETRIES = 2

/**
 * Retries network failures and 5xx answers, never a 4xx: the API has already decided, and
 * asking again only delays the screen's error or not-found state.
 */
export const shouldRetry = (failureCount: number, error: unknown) => {
  if (error instanceof ApiError && error.status < 500) return false
  return failureCount < MAX_RETRIES
}
