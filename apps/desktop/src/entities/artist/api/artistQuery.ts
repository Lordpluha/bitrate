import { queryOptions } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { orNotFound } from '@/shared/api/orNotFound'
import { parseResult } from '@/shared/api/parseResult'
import { artistSchema } from '@/shared/api/schemas/catalog'

/** Artist names rarely change; one cached profile serves every track row that shows it. */
export const ARTIST_STALE_TIME = 10 * 60_000

/** An artist by id — also how track rows name artists the API did not embed. */
export const artistQuery = (id: string) =>
  queryOptions({
    queryKey: ['artists', 'by-id', id] as const,
    queryFn: async () => {
      const result = await apiClient.GET('/api/v1/artists/{id}', { params: { path: { id } } })
      return orNotFound(parseResult(result, artistSchema.nullable()))
    },
    staleTime: ARTIST_STALE_TIME,
  })
