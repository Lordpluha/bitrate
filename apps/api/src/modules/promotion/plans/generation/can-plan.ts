import type { ReleaseDates } from './release-date'

/** A plan can start any time once the music is out; before that it needs an upcoming date. */
export const canPlan = ({ scheduledAt, publishedAt }: ReleaseDates, now: Date): boolean =>
  publishedAt !== null || (scheduledAt !== null && scheduledAt > now)
