import { Input, PasswordInput } from '@bitrate/ui-react'
import { useFieldError } from '@/shared/i18n/useFieldError'
import { AuthFailure } from '@/features/auth/ui/AuthFailure'
import { SocialSignIn } from '@/features/auth/ui/SocialSignIn'
import { useLoginForm } from '@/features/auth/model/useLoginForm'
import { ROUTES } from '@/shared/config/routes'
import { useT } from '@/shared/i18n/useT'
import { AppLink } from '@/shared/ui/AppLink'
import { FormField } from '@/shared/ui/FormField'
import { SubmitButton } from '@/shared/ui/SubmitButton'
import { AuthLayout } from '@/widgets/auth-layout/AuthLayout'

const linkClass = 'font-semibold text-[13px] text-primary hover:underline'

/** `Auth / Login`: email and password, with the failed and submitting states. */
export const LoginScreen = () => {
  const t = useT()
  const fieldError = useFieldError()
  const { form, submit, onSubmit } = useLoginForm()
  const { errors } = form.formState

  return (
    <AuthLayout
      headline={t('auth.brand.login')}
      subtitle={t('auth.login.subtitle')}
      title={t('auth.login.title')}
    >
      {submit.isError && (
        <AuthFailure
          error={submit.error}
          rejectedDescription={t('auth.login.failedDescription')}
          rejectedTitle={t('auth.login.failedTitle')}
        />
      )}
      <form className="flex flex-col gap-[22px]" noValidate onSubmit={onSubmit}>
        <div className="flex flex-col gap-3.5">
          <FormField
            error={fieldError(errors.email)}
            id="login-email"
            label={t('auth.fields.email')}
          >
            <Input
              autoComplete="email"
              placeholder={t('auth.fields.emailPlaceholder')}
              type="email"
              {...form.register('email')}
            />
          </FormField>
          <FormField
            error={fieldError(errors.password)}
            id="login-password"
            label={t('auth.fields.password')}
          >
            <PasswordInput autoComplete="current-password" {...form.register('password')} />
          </FormField>
          <AppLink className={`self-end ${linkClass}`} href={ROUTES.forgotPassword}>
            {t('auth.login.forgot')}
          </AppLink>
        </div>
        <SubmitButton pending={submit.isPending}>{t('auth.login.submit')}</SubmitButton>
      </form>
      <SocialSignIn />
      <p className="flex gap-1.5 text-[13px] text-muted-foreground">
        {t('auth.login.noAccount')}
        <AppLink className={linkClass} href={ROUTES.registration}>
          {t('auth.login.signUp')}
        </AppLink>
      </p>
    </AuthLayout>
  )
}
