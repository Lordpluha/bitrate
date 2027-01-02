import { z } from 'zod'
import type { PlanWindow } from './plan-window'

const CHANNELS = ['INSTAGRAM', 'TIKTOK', 'TELEGRAM', 'YOUTUBE_SHORTS'] as const
const KINDS = ['POST', 'FOLLOWER_MESSAGE', 'COUNTDOWN', 'ACTION'] as const

/** What the model must return for a plan window; anything else counts as a rejected attempt. */
export const planOutputSchema = ({ from, to }: PlanWindow) =>
  z.object({
    steps: z
      .array(
        z.object({
          offsetDays: z.number().int().min(from).max(to),
          kind: z.enum(KINDS),
          channels: z.array(z.enum(CHANNELS)),
          title: z.string().min(3).max(120),
          body: z.string().min(1).max(600),
        }),
      )
      .min(3)
      .max(16),
  })
export type PlanOutput = z.infer<ReturnType<typeof planOutputSchema>>
