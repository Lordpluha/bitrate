import { genreSlug, genreSlugCandidates } from './genre-slug'

/** Longest tag kept from a file; anything longer is a comment, not a genre name. */
const MAX_TAG_LENGTH = 64

/** At most this many genre tags are kept for one file. */
export const MAX_EMBEDDED_GENRES = 8

/** Separators taggers use to put several genres into one field ("Electronic; House"). */
const TAG_SEPARATORS = /[;,|/\\]/

/** A catalogue genre as far as tag matching is concerned. */
export type NamedGenre = { slug: string; name: string }

/**
 * Splits raw tag values into distinct, trimmed genre names in file order. Case-insensitive
 * duplicates, empty parts and over-long parts are dropped.
 */
export function splitGenreTags(values: readonly string[]): string[] {
  const seen = new Set<string>()
  const tags: string[] = []
  for (const value of values) {
    for (const part of value.split(TAG_SEPARATORS)) {
      const tag = part.replace(/\p{Cc}/gu, '').trim()
      const key = tag.toLowerCase()
      if (!tag || tag.length > MAX_TAG_LENGTH || seen.has(key)) continue
      seen.add(key)
      tags.push(tag)
      if (tags.length === MAX_EMBEDDED_GENRES) return tags
    }
  }
  return tags
}

/**
 * The catalogue genres that `tags` name, in tag order and each at most once. A tag matches a
 * genre by slug or by slugged name, trying the whole tag before its shorter suffixes.
 */
export function matchGenreTags<G extends NamedGenre>(
  tags: readonly string[],
  catalogue: readonly G[],
): G[] {
  const bySlug = new Map<string, G>()
  for (const genre of catalogue) bySlug.set(genre.slug, genre)
  for (const genre of catalogue) {
    const byName = genreSlug(genre.name)
    if (!bySlug.has(byName)) bySlug.set(byName, genre)
  }
  const matched = new Set<G>()
  for (const tag of tags) {
    const genre = genreSlugCandidates(tag)
      .map((slug) => bySlug.get(slug))
      .find((candidate) => candidate !== undefined)
    if (genre) matched.add(genre)
  }
  return [...matched]
}
