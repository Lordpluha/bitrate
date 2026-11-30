import { z } from 'zod'
import { mediaField } from './common'

export const SEARCH_TYPES = ['tracks', 'artists', 'albums', 'playlists'] as const

export type SearchType = (typeof SEARCH_TYPES)[number]

/**
 * One hit. `subtitle` is the artist (tracks, albums), the bio (artists) or the owner
 * (playlists); `image` is the cover or avatar.
 */
export const searchResultSchema = z.object({
  id: z.string(),
  title: z.string(),
  subtitle: z.string().nullish(),
  image: mediaField,
  type: z.string(),
  artistId: z.string().nullish(),
  ownerId: z.string().nullish(),
})

export type SearchResult = z.infer<typeof searchResultSchema>

export const searchResponseSchema = z.object({
  data: z.object({
    tracks: z.array(searchResultSchema),
    artists: z.array(searchResultSchema),
    albums: z.array(searchResultSchema),
    playlists: z.array(searchResultSchema),
  }),
  totals: z.object({
    tracks: z.number(),
    artists: z.number(),
    albums: z.number(),
    playlists: z.number(),
  }),
  topResult: searchResultSchema.nullish(),
})

export type SearchResponse = z.infer<typeof searchResponseSchema>
