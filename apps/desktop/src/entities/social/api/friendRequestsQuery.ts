import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { apiClient } from '@/shared/api/apiClient'
import { parseResult } from '@/shared/api/parseResult'
import { friendRequestSchema } from '@/shared/api/schemas/social'

export type FriendRequestDirection = 'incoming' | 'outgoing'

/** Friend requests the listener received, or sent and are still waiting on. */
export const friendRequestsQuery = (direction: FriendRequestDirection) =>
  queryOptions({
    queryKey: ['social', 'requests', direction] as const,
    queryFn: async () => {
      const result = await apiClient.GET('/api/v1/me/friend-requests', {
        params: { query: { direction } },
      })
      return parseResult(result, z.array(friendRequestSchema))
    },
  })
