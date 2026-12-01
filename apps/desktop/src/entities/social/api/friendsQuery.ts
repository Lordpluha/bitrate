import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { apiClient } from '@/shared/api/apiClient'
import { parseResult } from '@/shared/api/parseResult'
import { friendSchema } from '@/shared/api/schemas/social'

/** How often friends' presence and now-playing refresh while a screen shows them. */
const PRESENCE_REFRESH_MS = 30_000

/** The listener's friends, listening first, then online, away and offline. */
export const friendsQuery = queryOptions({
  queryKey: ['social', 'friends'] as const,
  queryFn: async () =>
    parseResult(await apiClient.GET('/api/v1/me/friends'), z.array(friendSchema)),
  refetchInterval: PRESENCE_REFRESH_MS,
})
