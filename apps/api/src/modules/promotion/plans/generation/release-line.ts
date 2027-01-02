import { dateFacts } from './date-facts'
import type { ReleaseFacts } from './plan-facts'

/** The release and whether listeners can already play it. */
export function releaseLine({ title, type, releaseDate, isOut }: ReleaseFacts): string {
  const date = dateFacts(releaseDate)[1]
  const status = isOut ? `already out since ${date}` : `not out yet, comes out ${date}`
  return `Release: "${title}" (${type.toLowerCase()}), ${status}.`
}
