import { queryOptions } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { orNotFound } from '@/shared/api/orNotFound'
import { parseResult } from '@/shared/api/parseResult'
import { publicUserSchema } from '@/shared/api/schemas/common'

/** A listener's public profile (a 404 or a `null` body both mean "not found"). */
export const userByUsernameQuery = (username: string) =>
  queryOptions({
    queryKey: ['social', 'user', username] as const,
    queryFn: async () => {
      const result = await apiClient.GET('/api/v1/users/username/{username}', {
        params: { path: { username } },
      })
      return orNotFound(parseResult(result, publicUserSchema.nullable()))
    },
  })
