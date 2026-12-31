import type { PromotionVoiceForm } from '@prisma/client'
import type { TranslationLanguage } from './translation-languages'

const EXAMPLES: Record<TranslationLanguage, { FEMININE: string; MASCULINE: string }> = {
  uk: { FEMININE: '"я закінчила"', MASCULINE: '"я закінчив"' },
  pl: { FEMININE: '"skończyłam"', MASCULINE: '"skończyłem"' },
}

/** How the musician writes about themselves, in the grammar of the target language. */
export function voiceFormRule(form: PromotionVoiceForm, language: TranslationLanguage): string {
  if (form === 'NEUTRAL') {
    return 'Where the musician writes about themselves, do not show their gender: never guess it or write both forms. Prefer an active sentence about the song, the present tense or a noun to a passive or impersonal verb.'
  }
  return `Where the musician writes "I", use the ${form.toLowerCase()} form, as in ${EXAMPLES[language][form]}. Keep "we" as "we".`
}
