import { queryOptions } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { ALL_PAGES_LIMIT, fetchAllPages } from '@/shared/api/fetchAllPages'
import { parseResult } from '@/shared/api/parseResult'
import { pageOf, publicUserSchema } from '@/shared/api/schemas/common'

/** Every listener the signed-in listener follows. */
export const followingUsersQuery = queryOptions({
  queryKey: ['social', 'following'] as const,
  queryFn: () =>
    fetchAllPages(async (page) =>
      parseResult(
        await apiClient.GET('/api/v1/users/me/following', {
          params: { query: { page, limit: ALL_PAGES_LIMIT } },
        }),
        pageOf(publicUserSchema),
      ),
    ),
})
