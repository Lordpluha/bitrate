import { Checkbox } from '@bitrate/ui-react'
import { useT } from '@/shared/i18n/useT'
import { DocumentLink } from './DocumentLink'

export type LegalConsentProps = {
  checked: boolean
  onChange: (checked: boolean) => void
  error?: string
}

/** The design's `Form/Checkbox Row` for the age and terms consent; the documents open on the web. */
export const LegalConsent = ({ checked, onChange, error }: LegalConsentProps) => {
  const t = useT()

  return (
    <div className="flex flex-col gap-1.5">
      <label
        className="flex items-start gap-3 text-[13px] text-muted-foreground"
        htmlFor="accept-legal"
      >
        <Checkbox
          aria-describedby={error ? 'accept-legal-error' : undefined}
          aria-invalid={Boolean(error)}
          checked={checked}
          className="mt-0.5"
          id="accept-legal"
          onCheckedChange={(value) => onChange(value === true)}
        />
        <span>
          {t('auth.registration.legalStart')}{' '}
          <DocumentLink document="terms" label={t('auth.registration.terms')} />{' '}
          {t('auth.registration.legalAnd')}{' '}
          <DocumentLink document="community" label={t('auth.registration.guidelines')} />
          {t('auth.registration.legalRead')}{' '}
          <DocumentLink document="privacy" label={t('auth.registration.privacy')} />.
        </span>
      </label>
      {error && (
        <p className="text-destructive text-xs" id="accept-legal-error">
          {error}
        </p>
      )}
    </div>
  )
}
