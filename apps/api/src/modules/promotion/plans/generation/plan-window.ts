/** A plan reaches four weeks before the release and four weeks after its later edge (spec D-11). */
export const PLAN_REACH_DAYS = 28

const DAY_MS = 86_400_000

/** The days a plan may use, counted from the release day (0), both ends included. */
export interface PlanWindow {
  from: number
  to: number
}

const utcDay = (date: Date) => Math.floor(date.getTime() / DAY_MS)

/**
 * A plan never starts in the past: it runs from today, at the earliest four weeks before the
 * release, until four weeks after the release or, once the music is out, after today.
 */
export function planWindow(releaseDate: Date, now: Date): PlanWindow {
  const today = utcDay(now) - utcDay(releaseDate)
  return {
    from: Math.max(-PLAN_REACH_DAYS, today),
    to: Math.max(0, today) + PLAN_REACH_DAYS,
  }
}
