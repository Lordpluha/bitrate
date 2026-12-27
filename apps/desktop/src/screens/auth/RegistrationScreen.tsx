import { Input, PasswordInput } from '@bitrate/ui-react'
import { Controller } from 'react-hook-form'
import { useFieldError } from '@/shared/i18n/useFieldError'
import { useRegistrationForm } from '@/features/auth/model/useRegistrationForm'
import { AuthFailure } from '@/features/auth/ui/AuthFailure'
import { LegalConsent } from '@/features/auth/ui/LegalConsent'
import { SocialSignIn } from '@/features/auth/ui/SocialSignIn'
import { ROUTES } from '@/shared/config/routes'
import { useT } from '@/shared/i18n/useT'
import { AppLink } from '@/shared/ui/AppLink'
import { FormField } from '@/shared/ui/FormField'
import { SubmitButton } from '@/shared/ui/SubmitButton'
import { AuthLayout } from '@/widgets/auth-layout/AuthLayout'

/** `Auth / Registration`: name, email, password twice and the consent, with validation errors. */
export const RegistrationScreen = () => {
  const t = useT()
  const fieldError = useFieldError()
  const { form, submit, onSubmit } = useRegistrationForm()
  const { errors } = form.formState

  return (
    <AuthLayout
      headline={t('auth.brand.registration')}
      subtitle={t('auth.registration.subtitle')}
      title={t('auth.registration.title')}
    >
      {submit.isError && (
        <AuthFailure
          error={submit.error}
          rejectedDescription={t('auth.registration.failedDescription')}
          rejectedTitle={t('auth.registration.failedTitle')}
        />
      )}
      <form className="flex flex-col gap-[22px]" noValidate onSubmit={onSubmit}>
        <div className="flex flex-col gap-3.5">
          <FormField
            error={fieldError(errors.fullName)}
            id="sign-up-name"
            label={t('auth.fields.fullName')}
          >
            <Input
              autoComplete="name"
              placeholder={t('auth.fields.fullNamePlaceholder')}
              {...form.register('fullName')}
            />
          </FormField>
          <FormField
            error={fieldError(errors.email)}
            id="sign-up-email"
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
            id="sign-up-password"
            label={t('auth.fields.password')}
          >
            <PasswordInput autoComplete="new-password" {...form.register('password')} />
          </FormField>
          <FormField
            error={fieldError(errors.confirmPassword)}
            id="sign-up-confirm"
            label={t('auth.fields.confirmPassword')}
          >
            <PasswordInput autoComplete="new-password" {...form.register('confirmPassword')} />
          </FormField>
          <Controller
            control={form.control}
            name="acceptLegal"
            render={({ field }) => (
              <LegalConsent
                checked={field.value}
                error={fieldError(errors.acceptLegal)}
                onChange={field.onChange}
              />
            )}
          />
        </div>
        <SubmitButton pending={submit.isPending}>{t('auth.registration.submit')}</SubmitButton>
      </form>
      <SocialSignIn
        accepted={form.watch('acceptLegal')}
        onConsentMissing={() => void form.trigger('acceptLegal', { shouldFocus: true })}
      />
      <p className="flex gap-1.5 text-[13px] text-muted-foreground">
        {t('auth.registration.haveAccount')}
        <AppLink className="font-semibold text-primary hover:underline" href={ROUTES.login}>
          {t('auth.registration.logIn')}
        </AppLink>
      </p>
    </AuthLayout>
  )
}
