import type { UngroundedClaim } from '../grounding'

const quoted = (claims: readonly UngroundedClaim[]) =>
  claims.map((claim) => `"${claim.value}"`).join(', ')

/** Problems with how the output is written, not with what it states. */
const FORM_KINDS: ReadonlySet<UngroundedClaim['kind']> = new Set([
  'term',
  'untranslated',
  'language',
])

/** What the regeneration is told about the rejected output; empty when nothing is known. */
export function correctionFor(claims: readonly UngroundedClaim[]): string {
  const missing = claims.filter((claim) => claim.kind === 'term')
  const untranslated = claims.filter((claim) => claim.kind === 'untranslated')
  const otherLanguage = claims.filter((claim) => claim.kind === 'language')
  const invented = claims.filter((claim) => !FORM_KINDS.has(claim.kind))
  return [
    invented.length > 0 &&
      `Your previous answer stated facts that are not in the context: ${quoted(invented)}. Remove them and use only the context.`,
    missing.length > 0 &&
      `Your previous answer dropped or changed protected terms: ${quoted(missing)}. Include each one exactly as written.`,
    untranslated.length > 0 &&
      `Your previous answer left text in English: ${quoted(untranslated)}. Translate it.`,
    otherLanguage.length > 0 &&
      `Your previous answer was not in English: ${quoted(otherLanguage)}. Write every draft in English.`,
  ]
    .filter(Boolean)
    .map((line) => `\n\n${line}`)
    .join('')
}
