import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { apiClient } from '@/shared/api/apiClient'
import { parseResult } from '@/shared/api/parseResult'
import { mediaField, pageOf } from '@/shared/api/schemas/common'

/** Every genre fits one request; the API sorts them alphabetically. */
const CATEGORIES_LIMIT = 100

const browseCategorySchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  /**
   * The tile colour (`#7c3aed`); the design's surface colour when missing. Only hex is kept:
   * the value goes into an inline style.
   */
  color: z
    .string()
    .regex(/^#[0-9a-f]{3,8}$/i)
    .nullable()
    .catch(null),
  cover: mediaField,
  description: z.string().nullable(),
})

export type BrowseCategory = z.infer<typeof browseCategorySchema>

/** The genres Search's "Browse all" offers. */
export const browseCategoriesQuery = queryOptions({
  queryKey: ['browse', 'categories'] as const,
  queryFn: async () => {
    const result = await apiClient.GET('/api/v1/browse/categories', {
      params: { query: { page: 1, limit: CATEGORIES_LIMIT } },
    })
    return parseResult(result, pageOf(browseCategorySchema)).data
  },
  staleTime: 30 * 60_000,
})
