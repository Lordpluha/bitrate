import { promotionVoiceForms } from '@entities/promotion'
import { useI18n } from '@shared/i18n'
import type { UseFormReturn } from 'react-hook-form'
import type { ProfileFormValues } from '../model/profileForm'

const FORMS = {
  FEMININE: [
    'promotion.voiceForm.feminine',
    'promotion.voiceForm.feminineHint',
  ],
  MASCULINE: [
    'promotion.voiceForm.masculine',
    'promotion.voiceForm.masculineHint',
  ],
  NEUTRAL: ['promotion.voiceForm.neutral', 'promotion.voiceForm.neutralHint'],
} as const

interface VoiceFormFieldProps {
  form: UseFormReturn<ProfileFormValues>
}

/** How the artist writes about themselves, for languages whose verbs show gender. */
export function VoiceFormField({ form }: VoiceFormFieldProps) {
  const { t } = useI18n()
  return (
    <fieldset
      aria-describedby="promotion-voice-form-hint"
      className="grid gap-3"
    >
      <legend className="text-sm">{t('promotion.voiceForm.title')}</legend>
      <p className="text-xs text-text-secondary" id="promotion-voice-form-hint">
        {t('promotion.voiceForm.hint')}
      </p>
      {promotionVoiceForms.map((voiceForm) => (
        <label className="flex items-start gap-3" key={voiceForm}>
          <input
            className="mt-1"
            type="radio"
            value={voiceForm}
            {...form.register('voiceForm')}
          />
          <span className="grid">
            <span className="text-sm">{t(FORMS[voiceForm][0])}</span>
            <span className="text-xs text-text-secondary">
              {t(FORMS[voiceForm][1])}
            </span>
          </span>
        </label>
      ))}
    </fieldset>
  )
}
