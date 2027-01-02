import { AUDIOSET_GENRES } from './audioset-genres'

/** At most this many detected genres are kept for one recording. */
const MAX_DETECTED_GENRES = 3

/**
 * Scores (logits) below this are noise. The model is cautious about genres: in the spec's
 * measurement the right one often scored around -3.
 */
const MIN_SCORE = -3.5

/**
 * The genres heard in a recording, strongest first. `windows` holds the model's output for each
 * excerpt; a genre counts with its best excerpt, because intros and breakdowns often hide it.
 */
export function pickGenres(windows: readonly ArrayLike<number>[]): string[] {
  return Object.entries(AUDIOSET_GENRES)
    .map(([index, tag]) => ({
      tag,
      score: Math.max(
        ...windows.map((scores) => scores[Number(index)] ?? Number.NEGATIVE_INFINITY),
      ),
    }))
    .filter(({ score }) => score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_DETECTED_GENRES)
    .map(({ tag }) => tag)
}
