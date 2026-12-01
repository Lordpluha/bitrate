import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { apiClient } from '@/shared/api/apiClient'
import { parseResult } from '@/shared/api/parseResult'
import { activitySchema } from '@/shared/api/schemas/social'

/** How many followed listeners the activity feed shows. */
const ACTIVITY_LIMIT = 30

/** What each followed listener played most recently, over the last week. */
export const activityQuery = queryOptions({
  queryKey: ['social', 'activity'] as const,
  queryFn: async () => {
    const result = await apiClient.GET('/api/v1/users/me/following/activity', {
      params: { query: { limit: ACTIVITY_LIMIT } },
    })
    return parseResult(result, z.array(activitySchema))
  },
})
