import { RecommendationAction, RecommendationSurface } from '@prisma/client'
import { createZodDto } from 'nestjs-zod'
import { z } from 'zod'

/** One client batch; the player flushes about every 30 s. */
export const MAX_EVENTS_PER_BATCH = 100

const RecommendationEventSchema = z.strictObject({
  trackId: z.uuid().describe('The recommended track'),
  surface: z.enum(RecommendationSurface).describe('Where it was shown'),
  action: z.enum(RecommendationAction).describe('Shown, played, saved or dismissed'),
  reasonKind: z.string().max(40).optional().describe('The reason kind shown with it'),
  position: z.int().min(0).max(1000).describe('0-based position in the list'),
  exploration: z.boolean().optional().describe('The track was an exploration pick'),
  occurredAt: z.iso.datetime({ offset: true }).describe('When it happened'),
})

export const RecordRecommendationEventsSchema = z.strictObject({
  events: z.array(RecommendationEventSchema).min(1).max(MAX_EVENTS_PER_BATCH),
})

export type RecommendationEventInput = z.infer<typeof RecommendationEventSchema>

export class RecordRecommendationEventsDto extends createZodDto(RecordRecommendationEventsSchema) {}
