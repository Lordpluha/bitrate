import { z } from 'zod'

/** Why the API recommended a track; `label` names what the reason points at. */
export const recommendationReasonSchema = z.object({
  artistId: z.string().optional(),
  friends: z.number().optional(),
  genreId: z.string().optional(),
  kind: z.enum([
    'SIMILAR_TO_TRACK',
    'FOLLOWED_ARTIST',
    'PICKED_GENRE',
    'FRIENDS_LISTENING',
    'NEW_RELEASE',
    'POPULAR',
  ]),
  label: z.string().optional(),
  trackId: z.string().optional(),
})

export type RecommendationReason = z.infer<typeof recommendationReasonSchema>
