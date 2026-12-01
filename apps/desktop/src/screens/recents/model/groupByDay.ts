type Listened = { listenedAt: string }

/** `today`, `yesterday`, or the local midnight (ms) of an older day, for a date heading. */
export type DayKey = 'today' | 'yesterday' | number

export type DayGroup<TEntry> = {
  day: DayKey
  entries: TEntry[]
}

const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()

const dayKey = (listenedAt: Date, now: Date): DayKey => {
  const day = startOfDay(listenedAt)
  const today = startOfDay(now)
  if (day === today) return 'today'
  const yesterday = new Date(now)
  yesterday.setDate(yesterday.getDate() - 1)
  return day === startOfDay(yesterday) ? 'yesterday' : day
}

/** Listens grouped by the local day they happened, in the order given (newest first). */
export const groupByDay = <TEntry extends Listened>(
  entries: readonly TEntry[],
  now: Date,
): DayGroup<TEntry>[] => {
  const groups: DayGroup<TEntry>[] = []
  for (const entry of entries) {
    const day = dayKey(new Date(entry.listenedAt), now)
    const last = groups.at(-1)
    if (last?.day === day) last.entries.push(entry)
    else groups.push({ day, entries: [entry] })
  }
  return groups
}
