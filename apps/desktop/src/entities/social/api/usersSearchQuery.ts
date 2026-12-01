import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { parseResult } from '@/shared/api/parseResult'
import { pageOf, publicUserSchema } from '@/shared/api/schemas/common'

/** How many listeners Find friends lists for a search. */
const PEOPLE_LIMIT = 20

/** Listeners whose username contains `username`; keeps the last results while typing. */
export const usersSearchQuery = (username: string) =>
  queryOptions({
    queryKey: ['social', 'people', username] as const,
    queryFn: async () => {
      const result = await apiClient.GET('/api/v1/users', {
        params: { query: { username, page: 1, limit: PEOPLE_LIMIT } },
      })
      return parseResult(result, pageOf(publicUserSchema)).data
    },
    enabled: username.length > 0,
    placeholderData: keepPreviousData,
  })
