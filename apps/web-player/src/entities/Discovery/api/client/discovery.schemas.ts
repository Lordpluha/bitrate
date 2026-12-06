import { z } from 'zod'
import { recommendationReasonSchema } from '@/shared/api/recommendationReason'

const paginationSchema = z.object({
  limit: z.number(),
  page: z.number(),
  total: z.number(),
})

const browseCategorySchema = z.object({
  _count: z.object({
    albums: z.number(),
    artists: z.number(),
    tracks: z.number(),
  }),
  color: z.string().nullable(),
  cover: z.string().nullable(),
  description: z.string().nullable(),
  id: z.string(),
  name: z.string(),
  slug: z.string(),
})

export const browseCategoriesSchema = paginationSchema.extend({
  data: z.array(browseCategorySchema),
})

const discoveryPlaylistSchema = z.object({
  _count: z.object({ tracks: z.number() }).optional(),
  cover: z.string().nullable(),
  description: z.string().nullable(),
  id: z.string(),
  title: z.string(),
  user: z
    .object({
      avatar: z.string().nullable(),
      id: z.string(),
      username: z.string(),
    })
    .optional(),
  userId: z.string(),
})

export const categoryPlaylistsSchema = paginationSchema.extend({
  data: z.array(discoveryPlaylistSchema),
})

const discoveryTrackSchema = z.object({
  artist: z
    .object({
      avatar: z.string().nullable(),
      id: z.string(),
      username: z.string(),
    })
    .optional(),
  artistId: z.string(),
  cover: z.string().nullable(),
  duration: z.number().nullable().optional(),
  id: z.string(),
  title: z.string(),
})

export const chartsSchema = paginationSchema.extend({
  data: z.array(discoveryTrackSchema),
})

const discoveryFeedItemSchema = z.looseObject({
  /** Co-listening engine only: a recommended track's "Why this?" (docs/specs/recommendations.md). */
  exploration: z.boolean().optional(),
  reason: recommendationReasonSchema.optional(),
  artist: z
    .object({
      avatar: z.string().nullable(),
      id: z.string(),
      username: z.string(),
    })
    .optional(),
  artistId: z.string().optional(),
  cover: z.string().nullable(),
  description: z.string().nullable().optional(),
  id: z.string(),
  title: z.string(),
  user: z
    .object({
      avatar: z.string().nullable(),
      id: z.string(),
      username: z.string(),
    })
    .optional(),
  userId: z.string().optional(),
})

export const recommendationsFeedSchema = z.object({
  sections: z.array(
    z.object({
      id: z.string(),
      items: z.array(discoveryFeedItemSchema),
      title: z.string(),
    }),
  ),
})

export const topTracksSchema = paginationSchema.extend({
  data: z.array(discoveryTrackSchema.extend({ plays: z.number() })),
})

const topArtistSchema = z.object({
  avatar: z.string().nullable(),
  backgroundImage: z.string().nullable().optional(),
  bio: z.string().nullable(),
  id: z.string(),
  plays: z.number(),
  username: z.string(),
})

export const topArtistsSchema = paginationSchema.extend({
  data: z.array(topArtistSchema),
})

/** One row of `GET /charts/artists`: a public artist and their distinct listeners in the window. */
const chartArtistSchema = z.object({
  avatar: z.string().nullable(),
  backgroundImage: z.string().nullable().optional(),
  bio: z.string().nullable(),
  id: z.string(),
  listeners: z.number(),
  username: z.string(),
  verified: z.boolean().optional(),
})

export const artistChartsSchema = paginationSchema.extend({
  data: z.array(chartArtistSchema),
})

export type BrowseCategoryResponse = z.infer<typeof browseCategorySchema>
export type DiscoveryFeedItem = z.infer<typeof discoveryFeedItemSchema>
export type DiscoveryPlaylist = z.infer<typeof discoveryPlaylistSchema>
export type DiscoveryTrack = z.infer<typeof discoveryTrackSchema>
export type RecommendationsFeed = z.infer<typeof recommendationsFeedSchema>
