import { Button } from '@bitrate/ui-react'
import { useState } from 'react'
import type { SocialProvider } from '@/shared/native/socialSignInCommand'
import { useT } from '@/shared/i18n/useT'
import { useStartSocialSignIn } from '../model/useStartSocialSignIn'
import { LegalConsent } from './LegalConsent'

export type SocialSignInProps = {
  /**
   * Whether the screen's own consent box is ticked (registration). Leave it out where the screen
   * has none (login): the buttons then bring their own.
   */
  accepted?: boolean
  /** Called when a provider is used before the screen's box is ticked, to show its error. */
  onConsentMissing?: () => void
}

const PROVIDERS: readonly {
  provider: SocialProvider
  label: 'auth.social.google' | 'auth.social.facebook'
}[] = [
  { provider: 'google', label: 'auth.social.google' },
  { provider: 'facebook', label: 'auth.social.facebook' },
]

/**
 * Google and Facebook sign-in. A provider can create an account, so it only starts once the
 * documents are accepted; before that the buttons say so instead of doing nothing. The sign-in
 * runs in the system browser and comes back on `bitrate://auth/callback`.
 */
export const SocialSignIn = ({ accepted, onConsentMissing }: SocialSignInProps) => {
  const t = useT()
  const [ownAccepted, setOwnAccepted] = useState(false)
  const [isConsentErrorShown, setIsConsentErrorShown] = useState(false)
  const start = useStartSocialSignIn()
  const hasOwnCheckbox = accepted === undefined
  const isAccepted = accepted ?? ownAccepted

  const choose = (provider: SocialProvider) => {
    if (isAccepted) {
      start.mutate(provider)
      return
    }
    if (hasOwnCheckbox) setIsConsentErrorShown(true)
    else onConsentMissing?.()
  }

  const changeOwnAccepted = (checked: boolean) => {
    setOwnAccepted(checked)
    if (checked) setIsConsentErrorShown(false)
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-center text-[13px] text-muted-foreground">{t('auth.social.or')}</p>
      {hasOwnCheckbox && (
        <LegalConsent
          checked={ownAccepted}
          error={isConsentErrorShown ? t('auth.social.consentRequired') : undefined}
          onChange={changeOwnAccepted}
        />
      )}
      {PROVIDERS.map(({ provider, label }) => (
        <Button
          disabled={start.isPending}
          key={provider}
          onClick={() => choose(provider)}
          type="button"
          variant="outline"
        >
          {t(label)}
        </Button>
      ))}
      {start.isSuccess && (
        <p className="text-[13px] text-muted-foreground" role="status">
          {t('auth.social.waiting')}
        </p>
      )}
      {start.isError && (
        <p className="text-destructive text-xs" role="alert">
          {t('auth.social.failed.generic')}
        </p>
      )}
    </div>
  )
}
