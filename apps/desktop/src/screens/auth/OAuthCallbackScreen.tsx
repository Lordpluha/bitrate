import { Spinner } from '@bitrate/ui-react'
import { useLocation } from '@tanstack/react-router'
import { socialFailureKey } from '@/features/auth/model/socialFailureKey'
import { useFinishSocialSignIn } from '@/features/auth/model/useFinishSocialSignIn'
import { ROUTES } from '@/shared/config/routes'
import { useT } from '@/shared/i18n/useT'
import { AppLink } from '@/shared/ui/AppLink'
import { FormAlert } from '@/shared/ui/FormAlert'
import { AuthCardLayout } from '@/widgets/auth-layout/AuthCardLayout'

/**
 * Where `bitrate://auth/callback` lands after a Google or Facebook sign-in in the browser: the
 * one-time code is redeemed here and the player (or the 2FA step) opens, or the failure is said.
 */
export const OAuthCallbackScreen = () => {
  const t = useT()
  const callback = useLocation({
    select: (location) => {
      const query = new URLSearchParams(location.searchStr)
      return { code: query.get('code'), error: query.get('error') }
    },
  })
  const { failure } = useFinishSocialSignIn(callback)

  if (failure) {
    return (
      <AuthCardLayout
        subtitle={t('auth.social.callbackSubtitle')}
        title={t('auth.social.failedTitle')}
      >
        <FormAlert
          description={t(socialFailureKey(failure.code))}
          title={t('auth.social.failedTitle')}
        />
        <AppLink
          className="font-semibold text-[13px] text-primary hover:underline"
          href={ROUTES.login}
        >
          {t('auth.backToLogin')}
        </AppLink>
      </AuthCardLayout>
    )
  }

  return (
    <AuthCardLayout
      subtitle={t('auth.social.callbackSubtitle')}
      title={t('auth.social.callbackTitle')}
    >
      <div className="flex justify-center py-6" role="status">
        <Spinner aria-label={t('auth.social.callbackTitle')} />
      </div>
    </AuthCardLayout>
  )
}
