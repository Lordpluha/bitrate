import { Controller } from 'react-hook-form'
import { useFieldError } from '@/features/auth/model/useFieldError'
import { useTwoFactorForm } from '@/features/auth/model/useTwoFactorForm'
import { AuthFailure } from '@/features/auth/ui/AuthFailure'
import { ROUTES } from '@/shared/config/routes'
import { useT } from '@/shared/i18n/useT'
import { AppLink } from '@/shared/ui/AppLink'
import { FormField } from '@/shared/ui/FormField'
import { OtpField } from '@/shared/ui/OtpField'
import { SubmitButton } from '@/shared/ui/SubmitButton'
import { AuthLayout } from '@/widgets/auth-layout/AuthLayout'

/** `Auth / Login / 2FA`: the six-digit code, with the invalid-code and verifying states. */
export const TwoFactorScreen = () => {
  const t = useT()
  const fieldError = useFieldError()
  const { form, submit, onSubmit } = useTwoFactorForm()
  const codeError = fieldError(form.formState.errors.code)

  return (
    <AuthLayout
      headline={t('auth.brand.twoFactor')}
      subtitle={t('auth.twoFactor.subtitle')}
      title={t('auth.twoFactor.title')}
    >
      {submit.isError && (
        <AuthFailure
          error={submit.error}
          rejectedDescription={t('auth.twoFactor.failedDescription')}
          rejectedTitle={t('auth.twoFactor.failedTitle')}
        />
      )}
      <form className="flex flex-col gap-[22px]" noValidate onSubmit={onSubmit}>
        <div className="flex flex-col gap-2">
          <FormField error={codeError} id="two-factor-code" label={t('auth.fields.code')}>
            <Controller
              control={form.control}
              name="code"
              render={({ field }) => (
                <OtpField
                  invalid={Boolean(codeError) || submit.isError}
                  onChange={field.onChange}
                  ref={field.ref}
                  value={field.value}
                />
              )}
            />
          </FormField>
          <p className="text-muted-foreground text-xs">{t('auth.fields.codeHint')}</p>
        </div>
        <SubmitButton pending={submit.isPending}>{t('auth.twoFactor.submit')}</SubmitButton>
      </form>
      <AppLink
        className="font-semibold text-[13px] text-primary hover:underline"
        href={ROUTES.login}
      >
        {t('auth.twoFactor.back')}
      </AppLink>
    </AuthLayout>
  )
}
