/**
 * Spellings that name the same genre as a catalogue slug. Keys and values are both slugs, so
 * a tag is slugged first and then looked up here.
 */
const GENRE_SLUG_ALIASES: Readonly<Record<string, string>> = {
  dnb: 'drum-and-bass',
  'd-and-b': 'drum-and-bass',
  'drum-bass': 'drum-and-bass',
  drumandbass: 'drum-and-bass',
  hiphop: 'hip-hop',
  'hip-hop-rap': 'hip-hop',
  rnb: 'r-and-b',
  'r-b': 'r-and-b',
  'rhythm-and-blues': 'r-and-b',
  lofi: 'lo-fi',
  electronica: 'electronic',
  synthpop: 'synth-pop',
  'chill-out': 'chill',
  chillout: 'chill',
}

/**
 * A catalogue-style slug for a genre name: lower-case ASCII words joined by hyphens, with `&`
 * and a standalone `n`/`'n'` spelled `and`, as in `drum-and-bass` and `r-and-b`.
 */
export function genreSlug(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/\s+'?n'?\s+/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** The slug a spelling stands for, after known aliases. */
function canonicalSlug(slug: string): string {
  return GENRE_SLUG_ALIASES[slug] ?? slug
}

/**
 * Slugs a free-text genre tag may mean, most specific first: the whole tag, then each shorter
 * word suffix, so "Future House" can still land on `house` when the catalogue has no
 * `future-house`. A name joined by `and` is one genre and is never shortened, so
 * `drum-and-bass` cannot fall back to `bass`.
 */
export function genreSlugCandidates(tag: string): string[] {
  const words = genreSlug(tag).split('-').filter(Boolean)
  if (words.length === 0) return []
  const suffixes = words.includes('and') ? [words] : words.map((_, start) => words.slice(start))
  return [...new Set(suffixes.map((suffix) => canonicalSlug(suffix.join('-'))))]
}
