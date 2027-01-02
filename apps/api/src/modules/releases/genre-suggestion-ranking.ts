/**
 * Where a genre suggestion comes from, strongest evidence first:
 * - `FILE_TAG`: the genre tag the artist's tagger wrote into the uploaded master.
 * - `AUDIO_ANALYSIS`: genres the audio model heard in the uploaded master.
 * - `RELEASE`: genres the artist already chose for other recordings on the same release.
 * - `ARTIST_HISTORY`: genres the artist uses most on other releases and credited tracks.
 */
export const GENRE_SUGGESTION_SOURCES = [
  'FILE_TAG',
  'AUDIO_ANALYSIS',
  'RELEASE',
  'ARTIST_HISTORY',
] as const

/** One of {@link GENRE_SUGGESTION_SOURCES}. */
export type GenreSuggestionSource = (typeof GENRE_SUGGESTION_SOURCES)[number]

/** Candidate genres from one source, best first. */
export type GenreSuggestionGroup<G> = { source: GenreSuggestionSource; genres: readonly G[] }

/** A genre offered to the artist and the evidence it was picked from. */
export type GenreSuggestion<G> = { genre: G; source: GenreSuggestionSource }

/**
 * Merges candidate groups into at most `limit` suggestions. Groups are ranked by
 * {@link GENRE_SUGGESTION_SOURCES} order; a genre is listed once, under its strongest source,
 * and genres the recording already has are left out.
 */
export function rankGenreSuggestions<G extends { id: string }>(
  groups: readonly GenreSuggestionGroup<G>[],
  chosenGenreIds: ReadonlySet<string>,
  limit: number,
): GenreSuggestion<G>[] {
  const rank = (source: GenreSuggestionSource) => GENRE_SUGGESTION_SOURCES.indexOf(source)
  const ordered = [...groups].sort((a, b) => rank(a.source) - rank(b.source))
  const seen = new Set(chosenGenreIds)
  const suggestions: GenreSuggestion<G>[] = []
  for (const { source, genres } of ordered) {
    for (const genre of genres) {
      if (suggestions.length === limit) return suggestions
      if (seen.has(genre.id)) continue
      seen.add(genre.id)
      suggestions.push({ genre, source })
    }
  }
  return suggestions
}
