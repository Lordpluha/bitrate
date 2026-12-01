import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { apiClient } from '@/shared/api/apiClient'
import { parseResult } from '@/shared/api/parseResult'
import { albumSchema, trackSchema } from '@/shared/api/schemas/catalog'
import { playlistSchema } from '@/shared/api/schemas/playlist'

/** The shelves Home knows how to draw; the section `id` says what its items are. */
const sectionSchema = z.discriminatedUnion('id', [
  z.object({ id: z.literal('made-for-you'), title: z.string(), items: z.array(trackSchema) }),
  z.object({ id: z.literal('on-repeat'), title: z.string(), items: z.array(trackSchema) }),
  z.object({ id: z.literal('new-releases'), title: z.string(), items: z.array(albumSchema) }),
  z.object({
    id: z.literal('popular-playlists'),
    title: z.string(),
    items: z.array(playlistSchema),
  }),
])

export type FeedSection = z.infer<typeof sectionSchema>

/**
 * Home: tracks made for the listener, what they have on repeat, new releases and playlists.
 * Sections are read one by one, so a shelf the API adds later is skipped instead of breaking
 * the whole screen.
 */
export const feedQuery = queryOptions({
  queryKey: ['discovery', 'feed'] as const,
  queryFn: async (): Promise<FeedSection[]> => {
    const { sections } = parseResult(
      await apiClient.GET('/api/v1/recommendations/feed'),
      z.object({ sections: z.array(z.unknown()) }),
    )
    return sections.flatMap((section) => {
      const parsed = sectionSchema.safeParse(section)
      return parsed.success && parsed.data.items.length > 0 ? [parsed.data] : []
    })
  },
})
