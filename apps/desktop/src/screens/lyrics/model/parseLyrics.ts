/** One lyric line; `time` is when it starts, in seconds, for synced (LRC) lyrics. */
export type LyricLine = {
  time: number | null
  text: string
}

export type Lyrics = {
  /** Whether the lines carry times, so the current one can be followed and seeked to. */
  timed: boolean
  lines: LyricLine[]
}

/** `[mm:ss]`, `[mm:ss.x]`, `[mm:ss.xx]` or `[mm:ss.xxx]`. */
const TIME_TAG = /\[(\d{1,3}):(\d{2}(?:\.\d{1,3})?)\]/g
/** `[ar:…]`, `[ti:…]`, `[offset:…]` and other LRC header tags. */
const META_TAG = /^\[[a-z]+:.*\]$/i

const timedLines = (raw: string): LyricLine[] =>
  raw.split(/\r?\n/).flatMap((line) => {
    const times = [...line.matchAll(TIME_TAG)].map(
      ([, minutes, seconds]) => Number(minutes) * 60 + Number(seconds),
    )
    const text = line.replace(TIME_TAG, '').trim()
    return times.map((time) => ({ time, text }))
  })

/** Lyrics as the API stores them: LRC with timestamps, or plain text. */
export const parseLyrics = (raw: string): Lyrics => {
  const timed = timedLines(raw)
  if (timed.length > 0) {
    return { timed: true, lines: timed.sort((a, b) => (a.time ?? 0) - (b.time ?? 0)) }
  }
  const lines = raw
    .trim()
    .split(/\r?\n/)
    .filter((line) => !META_TAG.test(line.trim()))
    .map((line) => ({ time: null, text: line.trim() }))
  return { timed: false, lines }
}

/** The line being sung at `seconds`: the last one that has started, or -1 before the first. */
export const activeLineIndex = (lines: readonly LyricLine[], seconds: number): number => {
  let active = -1
  lines.forEach((line, index) => {
    if (line.time !== null && line.time <= seconds) active = index
  })
  return active
}
