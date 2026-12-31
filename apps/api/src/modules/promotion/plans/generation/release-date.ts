/** The two dates a release may carry. */
export interface ReleaseDates {
  scheduledAt: Date | null
  /** When it first went live on Bitrate; null until then. */
  publishedAt: Date | null
}

/**
 * The day a plan counts from. A premiere opens seconds before its planned time and a late
 * release after it, so a published release takes the later of its two dates.
 */
export function releaseDateOf({ scheduledAt, publishedAt }: ReleaseDates): Date | null {
  if (!(publishedAt && scheduledAt)) return publishedAt ?? scheduledAt
  return publishedAt > scheduledAt ? publishedAt : scheduledAt
}
