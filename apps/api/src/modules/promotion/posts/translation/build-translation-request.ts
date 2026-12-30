import type { PromotionVoiceForm } from '@prisma/client'
import { LANGUAGE_NAMES, type TranslationLanguage } from './translation-languages'
import { voiceFormRule } from './voice-form-rule'

export const TRANSLATION_SYSTEM_PROMPT = [
  'You translate short social media posts by a musician from English.',
  'Keep the tone, line breaks and emoji. Sound natural to a native speaker, not literal.',
  'Copy every protected term exactly as given: never translate, transliterate or decline it.',
  'Translate everything else, including "by", even when a name is already in the target language.',
  'Add nothing that is not in the source: no notes, no corrections.',
].join('\n')

/** The prompt for one translation and the facts the grounding check may accept. */
export function buildTranslationRequest(
  source: string,
  language: TranslationLanguage,
  terms: readonly string[],
  voiceForm: PromotionVoiceForm,
): { prompt: string; facts: string[] } {
  const prompt = [
    `Translate into ${LANGUAGE_NAMES[language]}.`,
    voiceFormRule(voiceForm, language),
    terms.length > 0 ? `Protected terms: ${terms.map((t) => `"${t}"`).join(', ')}.` : '',
    'Source:',
    source,
  ]
    .filter(Boolean)
    .join('\n')
  return { prompt, facts: [source, ...terms] }
}
