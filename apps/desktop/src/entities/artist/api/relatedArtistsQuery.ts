import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { apiClient } from '@/shared/api/apiClient'
import { parseResult } from '@/shared/api/parseResult'
import { artistSchema } from '@/shared/api/schemas/catalog'

/** How many related artists the page shows. */
const RELATED_LIMIT = 8

/** The API answers with a plain array or a page, depending on version. */
const relatedSchema = z.union([z.array(artistSchema), z.object({ data: z.array(artistSchema) })])

/** Artists related to one, for the artist page's "Fans also like". */
export const relatedArtistsQuery = (artistId: string) =>
  queryOptions({
    queryKey: ['artists', 'related', artistId] as const,
    queryFn: async () => {
      const result = await apiClient.GET('/api/v1/recommendations/related-artists/{artistId}', {
        params: { path: { artistId }, query: { limit: RELATED_LIMIT } },
      })
      const body = parseResult(result, relatedSchema)
      return Array.isArray(body) ? body : body.data
    },
  })
