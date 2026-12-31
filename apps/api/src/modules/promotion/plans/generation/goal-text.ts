import type { PromotionGoal } from '@prisma/client'

/** What each goal means, in the words the model reads. */
export const GOAL_TEXT: Record<PromotionGoal, string> = {
  STREAMS: 'more plays on Bitrate',
  FOLLOWERS: 'new followers on Bitrate',
  BUZZ: 'anticipation before the release',
}
