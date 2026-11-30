const pad = (value: number) => String(value).padStart(2, '0')

/**
 * A track or collection length as the player shows it: `3:07`, or `1:02:45` past an hour.
 * Negative, fractional or missing values are clamped to whole non-negative seconds.
 */
export const formatDuration = (seconds: number | null | undefined) => {
  const total = Math.max(0, Math.floor(seconds ?? 0))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const rest = total % 60
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(rest)}` : `${minutes}:${pad(rest)}`
}
