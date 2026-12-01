import { queryOptions } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { orNotFound } from '@/shared/api/orNotFound'
import { parseResult } from '@/shared/api/parseResult'
import { trackSchema } from '@/shared/api/schemas/catalog'

/** One track by id — for hits that list a track without what the player needs. */
export const trackQuery = (id: string) =>
  queryOptions({
    queryKey: ['tracks', 'by-id', id] as const,
    queryFn: async () => {
      const result = await apiClient.GET('/api/v1/tracks/{id}', { params: { path: { id } } })
      return orNotFound(parseResult(result, trackSchema.nullable()))
    },
    staleTime: 10 * 60_000,
  })
