import type { PromotionGoal } from '@prisma/client'

const GOAL_TEXT: Record<PromotionGoal, string> = {
  STREAMS: 'more plays on Bitrate',
  FOLLOWERS: 'new followers on Bitrate',
  BUZZ: 'anticipation before the release',
}

/** The goal in the words the model reads; nobody can anticipate music that is already out. */
export const goalText = (goal: PromotionGoal, isOut: boolean): string =>
  goal === 'BUZZ' && isOut ? 'new attention for music that is already out' : GOAL_TEXT[goal]
