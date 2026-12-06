'use client'

import { Button, type Checkbox, cn } from '@bitrate/ui-react'
import { getOAuthUrl } from '@features/Auth/api/oauth'
import { socialProviders } from '@features/Auth/model/oauthProviders'
import { useI18n } from '@shared/i18n'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { type ComponentRef, useId, useRef, useState } from 'react'
import { AUTH_BUTTON_CLASS } from './authStyles'
import { ProviderTile } from './ProviderTile'
import { SocialLegalConsent } from './SocialLegalConsent'

/** Shown up front; the rest of the providers wait behind "More options". */
const [GOOGLE, ...REST] = socialProviders
const FEATURED = REST.slice(0, 2)
const MORE = REST.slice(2)
const LIVE_LABELS = socialProviders
  .filter((provider) => provider.activeProvider)
  .map((provider) => provider.label)

type OAuthButtonsProps = {
  /**
   * Whether the surrounding form's own "I accept" checkbox is ticked. Leave it out where there
   * is no such checkbox (sign-in): the buttons then bring one of their own.
   */
  accepted?: boolean
  /**
   * Called when a provider is used before the form's checkbox is ticked, so the form can show
   * its "acceptance is required" error. Not needed when the buttons bring their own checkbox.
   */
  onConsentMissing?: () => void
  /** Cancels a deletion the listener asked for earlier. */
  restoreAccount?: boolean
}

/**
 * Social sign-in. A provider can create an account for a new user, so the providers only lead
 * on once the Terms of Use, Community Guidelines and Privacy Policy are accepted. Before that
 * they stay clickable and say that acceptance is required, instead of looking broken.
 */
export const OAuthButtons = ({
  accepted,
  onConsentMissing,
  restoreAccount = false,
}: OAuthButtonsProps) => {
  const { locale, t } = useI18n()
  const [ownAccepted, setOwnAccepted] = useState(false)
  const [isConsentErrorShown, setIsConsentErrorShown] = useState(false)
  const [isMoreOpen, setIsMoreOpen] = useState(false)
  const consentRef = useRef<ComponentRef<typeof Checkbox>>(null)
  const moreId = useId()
  const hasOwnCheckbox = accepted === undefined
  const isUnlocked = accepted ?? ownAccepted
  const googleLabel = GOOGLE
    ? t('auth.oauth.continueWith', { provider: GOOGLE.label })
    : ''
  const liveProviders = new Intl.ListFormat(locale, {
    type: 'conjunction',
  }).format(LIVE_LABELS)
  const googleUrl =
    GOOGLE?.activeProvider &&
    getOAuthUrl(GOOGLE.activeProvider, {
      acceptLegal: true,
      restoreAccount,
    })

  const explainConsentRequired = () => {
    if (!hasOwnCheckbox) {
      onConsentMissing?.()
      return
    }
    setIsConsentErrorShown(true)
    consentRef.current?.focus()
  }

  const changeOwnAccepted = (checked: boolean) => {
    setOwnAccepted(checked)
    if (checked) setIsConsentErrorShown(false)
  }

  return (
    <div className="flex flex-col gap-2.5">
      {hasOwnCheckbox ? (
        <SocialLegalConsent
          checked={ownAccepted}
          error={
            isConsentErrorShown ? t('validation.legal.required') : undefined
          }
          id="social-accept-legal"
          onCheckedChange={changeOwnAccepted}
          ref={consentRef}
        />
      ) : null}

      {GOOGLE ? (
        isUnlocked && googleUrl ? (
          <Button
            asChild
            className={cn(AUTH_BUTTON_CLASS, 'px-4')}
            variant="outline"
          >
            <a href={googleUrl}>{googleLabel}</a>
          </Button>
        ) : (
          <Button
            className={cn(AUTH_BUTTON_CLASS, 'px-4')}
            onClick={explainConsentRequired}
            type="button"
            variant="outline"
          >
            {googleLabel}
          </Button>
        )
      ) : null}

      <div className="flex gap-2">
        {FEATURED.map((provider) => (
          <ProviderTile
            isUnlocked={isUnlocked}
            key={provider.id}
            onLocked={explainConsentRequired}
            provider={provider}
            restoreAccount={restoreAccount}
          />
        ))}
      </div>

      {isMoreOpen ? (
        <section
          aria-labelledby={`${moreId}-title`}
          className="flex flex-col gap-2 rounded-[14px] border border-border bg-card p-[23px]"
          id={moreId}
        >
          <div className="flex items-center justify-between gap-3">
            <h2
              className="text-sm leading-[1.2] font-semibold text-foreground"
              id={`${moreId}-title`}
            >
              {t('auth.oauth.moreTitle')}
            </h2>
            <Button
              aria-controls={moreId}
              aria-expanded
              aria-label={t('auth.oauth.hideMore')}
              className="size-9 rounded-lg p-0"
              onClick={() => setIsMoreOpen(false)}
              type="button"
              variant="ghost"
            >
              <ChevronUp aria-hidden="true" className="size-5" />
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {MORE.map((provider) => (
              <ProviderTile
                isUnlocked={isUnlocked}
                key={provider.id}
                onLocked={explainConsentRequired}
                provider={provider}
                restoreAccount={restoreAccount}
              />
            ))}
          </div>
          <p className="text-xs leading-[1.25] text-muted-foreground">
            {t('auth.oauth.comingSoon', { providers: liveProviders })}
          </p>
        </section>
      ) : (
        <Button
          aria-expanded={false}
          className={cn(AUTH_BUTTON_CLASS, 'gap-1.5 px-4')}
          onClick={() => setIsMoreOpen(true)}
          type="button"
          variant="ghost"
        >
          <ChevronDown aria-hidden="true" className="size-4" />
          {t('auth.oauth.more', { count: MORE.length })}
        </Button>
      )}
    </div>
  )
}
