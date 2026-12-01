import type { Language } from './languages'

/** Each unit and how many seconds it spans, largest first. */
const UNITS: readonly [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 86_400],
  ['month', 30 * 86_400],
  ['week', 7 * 86_400],
  ['day', 86_400],
  ['hour', 3600],
  ['minute', 60],
]

/** "5 minutes ago", "yesterday", "3 weeks ago" — in the largest unit that fits. */
export const formatRelativeTime = (iso: string, now: Date, language: Language): string => {
  const format = new Intl.RelativeTimeFormat(language, { numeric: 'auto' })
  const seconds = (new Date(iso).getTime() - now.getTime()) / 1000
  for (const [unit, span] of UNITS) {
    if (Math.abs(seconds) >= span) return format.format(Math.round(seconds / span), unit)
  }
  return format.format(0, 'second')
}
