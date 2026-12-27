import { Checkbox } from '@bitrate/ui-react'
import type { ComponentRef, Ref } from 'react'
import { AuthFieldError } from './AuthFieldError'
import { LegalConsentLabel } from './LegalConsentLabel'

type SocialLegalConsentProps = {
  checked: boolean
  /** Shown under the box after a provider was used before it was ticked. */
  error?: string
  id: string
  onCheckedChange: (checked: boolean) => void
  /** Lets the buttons move focus to the box when they explain it is required. */
  ref?: Ref<ComponentRef<typeof Checkbox>>
}

/**
 * The checkbox that unlocks the social sign-in buttons where no form checkbox exists.
 * Continuing with a provider creates an account for a new user, so it must be ticked first.
 */
export const SocialLegalConsent = ({
  checked,
  error,
  id,
  onCheckedChange,
  ref,
}: SocialLegalConsentProps) => {
  const errorId = `${id}-error`

  return (
    <div className="space-y-1.5">
      <div className="flex items-start gap-2.5">
        <Checkbox
          aria-describedby={error ? errorId : undefined}
          aria-invalid={Boolean(error)}
          checked={checked}
          className="mt-0.5 size-4 rounded border-input bg-transparent"
          id={id}
          onCheckedChange={onCheckedChange}
          ref={ref}
        />
        <LegalConsentLabel id={id} />
      </div>
      {error ? <AuthFieldError id={errorId}>{error}</AuthFieldError> : null}
    </div>
  )
}
