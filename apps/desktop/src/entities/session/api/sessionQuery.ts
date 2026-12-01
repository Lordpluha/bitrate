import { queryOptions } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { ApiError } from '@/shared/api/ApiError'
import type { ApiData } from '@/shared/api/types'

/** The signed-in listener as `/auth/me` returns it. */
export type SessionUser = ApiData<'/api/v1/auth/me'>

/**
 * The current session: the listener, or `null` when signed out (a 401 the refresh could not
 * fix). Any other failure is an error, so a down API is not mistaken for "signed out".
 */
export const sessionQuery = queryOptions({
  queryKey: ['session', 'me'] as const,
  queryFn: async (): Promise<SessionUser | null> => {
    const { data, error, response } = await apiClient.GET('/api/v1/auth/me')
    if (response.status === 401) return null
    if (!response.ok || !data) throw new ApiError(response.status, error)
    return data
  },
  staleTime: Number.POSITIVE_INFINITY,
  retry: false,
})
