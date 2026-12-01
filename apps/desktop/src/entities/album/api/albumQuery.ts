import { queryOptions } from '@tanstack/react-query'
import { orNotFound } from '@/shared/api/orNotFound'
import { rawRequest } from '@/shared/api/rawRequest'
import { readJson } from '@/shared/api/readJson'
import { albumSchema } from '@/shared/api/schemas/catalog'

/**
 * An album with its tracks in disc and track order (not-found when the API answers null).
 * The contract declares neither the `{id}` parameter nor the tracks, hence the raw request.
 */
export const albumQuery = (id: string) =>
  queryOptions({
    queryKey: ['albums', 'by-id', id] as const,
    queryFn: async () => {
      const response = await rawRequest({
        method: 'GET',
        path: `/api/v1/albums/${encodeURIComponent(id)}`,
      })
      return orNotFound(await readJson(response, albumSchema.nullable()))
    },
  })
