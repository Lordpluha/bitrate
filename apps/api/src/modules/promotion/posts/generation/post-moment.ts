import type { ReleaseFacts } from '../../plans/generation'

/** What readers can do on the day the post goes out, so the draft uses the right tense. */
export function postMoment(offsetDays: number, { isOut }: ReleaseFacts): string {
  if (isOut || offsetDays > 0) return 'When this post goes out, the release is already out.'
  if (offsetDays === 0) return 'This post goes out on release day.'
  return 'When this post goes out, the release is not out yet.'
}
