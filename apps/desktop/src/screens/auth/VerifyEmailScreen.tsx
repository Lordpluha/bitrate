import { Button, Spinner } from '@bitrate/ui-react'
import { useMutation } from '@tanstack/react-query'
import { useLocation } from '@tanstack/react-router'
import { verifyEmail } from '@/entities/session/api/verifyEmail'
import { ResendVerification } from '@/features/auth/ui/ResendVerification'
import { useT } from '@/shared/i18n/useT'
import { FormAlert } from '@/shared/ui/FormAlert'
import { AuthCardLayout } from '@/widgets/auth-layout/AuthCardLayout'

/**
 * `Auth / Verify email`. Opened from the email's link it carries `?token=` and confirms on a
 * click; opened after sign-up it carries `?email=` and offers to resend the link.
 */
export const VerifyEmailScreen = () => {
  const t = useT()
  const params = useLocation({ select: (l) => new URLSearchParams(l.searchStr) })
  const token = params.get('token')
  const verify = useMutation({ mutationFn: verifyEmail, meta: { silent: true } })

  return (
    <AuthCardLayout
      subtitle={token ? t('auth.verify.confirmDescription') : t('auth.verify.noTokenDescription')}
      title={t('auth.verify.title')}
    >
      {verify.isSuccess && (
        <FormAlert
          description={t('auth.verify.doneDescription')}
          title={t('auth.verify.doneTitle')}
          tone="success"
        />
      )}
      {verify.isError && (
        <FormAlert
          description={t('auth.verify.failedDescription')}
          title={t('auth.verify.failedTitle')}
        />
      )}
      {token && !verify.isSuccess && (
        <Button
          aria-busy={verify.isPending}
          className="h-9 w-full"
          disabled={verify.isPending}
          onClick={() => verify.mutate(token)}
          variant="primary"
        >
          {verify.isPending && <Spinner aria-hidden="true" className="size-4" />}
          {verify.isPending ? t('auth.verify.verifying') : t('auth.verify.confirm')}
        </Button>
      )}
      {!verify.isSuccess && <ResendVerification initialEmail={params.get('email') ?? ''} />}
    </AuthCardLayout>
  )
}
