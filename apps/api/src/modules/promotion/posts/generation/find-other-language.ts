import type { UngroundedClaim } from '../../ai/grounding'
import type { PostsOutput } from './posts-output.schema'

/** Fewer foreign words can be a name in another form, not a draft in another language. */
const MIN_WORDS = 3

const words = (text: string): string[] => text.match(/\p{L}+/gu) ?? []
const isLatin = (word: string) => /^\p{Script=Latin}+$/u.test(word)

/**
 * Drafts written in another alphabet: the master must be English, because translations start
 * from it. Languages in the Latin alphabet, such as Polish, are not detected.
 */
export function findOtherLanguage(
  output: PostsOutput,
  names: readonly string[],
): UngroundedClaim[] {
  const known = new Set(names.flatMap(words))
  return output.posts.flatMap((post) => {
    const foreign = words(post.text).filter((word) => !(isLatin(word) || known.has(word)))
    return foreign.length < MIN_WORDS
      ? []
      : [{ kind: 'language' as const, value: foreign.slice(0, MIN_WORDS).join(' ') }]
  })
}
