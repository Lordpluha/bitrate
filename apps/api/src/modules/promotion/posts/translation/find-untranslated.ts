import type { UngroundedClaim } from '../../ai/grounding'

/** Shorter leftovers can be a quoted name or a common phrase, not a sentence left in English. */
const MIN_WORDS = 4

const sentences = (text: string) =>
  text
    .split(/\n|(?<=[.!?])\s/u)
    .map((sentence) => sentence.trim())
    .filter(Boolean)

/** How many words of `sentence` are left for the translator once the kept terms are out. */
function wordsToTranslate(sentence: string, terms: readonly string[]): number {
  const longestFirst = [...terms].sort((a, b) => b.length - a.length)
  const rest = longestFirst.reduce((text, term) => text.replaceAll(term, ' '), sentence)
  return rest.match(/\p{L}+/gu)?.length ?? 0
}

/** Source sentences a translation repeats word for word; each sends the model back once. */
export function findUntranslated(
  source: string,
  translation: string,
  terms: readonly string[],
): UngroundedClaim[] {
  const translated = new Set(sentences(translation))
  return sentences(source)
    .filter(
      (sentence) => translated.has(sentence) && wordsToTranslate(sentence, terms) >= MIN_WORDS,
    )
    .map((sentence) => ({ kind: 'untranslated' as const, value: sentence }))
}
