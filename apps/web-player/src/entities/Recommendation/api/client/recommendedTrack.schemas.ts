import { z } from 'zod'
import { recommendationReasonSchema } from '@/shared/api/recommendationReason'

/** A recommended track with the reason it was picked (`RecommendedTrackEntity`). */
export const recommendedTrackSchema = z.looseObject({
  artist: z.looseObject({ id: z.string(), username: z.string() }),
  artistId: z.string(),
  cover: z.string().nullable(),
  duration: z.number().nullable(),
  exploration: z.boolean(),
  explicit: z.boolean(),
  id: z.string(),
  reason: recommendationReasonSchema,
  title: z.string(),
})

export const recommendedTracksSchema = z.array(recommendedTrackSchema)

export type RecommendedTrack = z.infer<typeof recommendedTrackSchema>
