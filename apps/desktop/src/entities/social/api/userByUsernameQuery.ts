import { queryOptions } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { parseResult } from '@/shared/api/parseResult'
import { publicUserSchema } from '@/shared/api/schemas/common'

/** A listener's public profile (404 when there is no such username). */
export const userByUsernameQuery = (username: string) =>
  queryOptions({
    queryKey: ['social', 'user', username] as const,
    queryFn: async () => {
      const result = await apiClient.GET('/api/v1/users/username/{username}', {
        params: { path: { username } },
      })
      return parseResult(result, publicUserSchema)
    },
  })
