import type { UngroundedClaim } from '../../ai/grounding'
import { findMissingTerms } from './find-missing-terms'
import { findUntranslated } from './find-untranslated'

/** Everything that sends a translation back: dropped terms and sentences left in English. */
export function checkTranslation(
  source: string,
  translation: string,
  terms: readonly string[],
): UngroundedClaim[] {
  return [...findMissingTerms(translation, terms), ...findUntranslated(source, translation, terms)]
}
