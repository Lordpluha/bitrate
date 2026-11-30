import { zodResolver } from '@hookform/resolvers/zod'
import { Input } from '@bitrate/ui-react'
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { requestPasswordReset } from '@/entities/session/api/requestPasswordReset'
import { emailField } from '@/features/auth/model/credentialSchemas'
import { useFieldError } from '@/features/auth/model/useFieldError'
import { AuthFailure } from '@/features/auth/ui/AuthFailure'
import { useT } from '@/shared/i18n/useT'
import { FormAlert } from '@/shared/ui/FormAlert'
import { FormField } from '@/shared/ui/FormField'
import { SubmitButton } from '@/shared/ui/SubmitButton'
import { AuthCardLayout } from '@/widgets/auth-layout/AuthCardLayout'

const forgotSchema = z.object({ email: emailField })

/** `Auth / Forgot password`: the email, then the link-sent confirmation in its place. */
export const ForgotPasswordScreen = () => {
  const t = useT()
  const fieldError = useFieldError()
  const form = useForm({ resolver: zodResolver(forgotSchema), defaultValues: { email: '' } })
  const submit = useMutation({
    mutationFn: ({ email }: z.infer<typeof forgotSchema>) => requestPasswordReset(email),
    meta: { silent: true },
  })

  return (
    <AuthCardLayout subtitle={t('auth.forgot.subtitle')} title={t('auth.forgot.title')}>
      {submit.isSuccess ? (
        <FormAlert
          description={t('auth.forgot.sentDescription')}
          title={t('auth.forgot.sentTitle')}
          tone="success"
        />
      ) : (
        <form
          className="flex flex-col gap-5"
          noValidate
          onSubmit={form.handleSubmit((values) => submit.mutate(values))}
        >
          {submit.isError && (
            <AuthFailure
              error={submit.error}
              rejectedDescription={t('auth.errors.email')}
              rejectedTitle={t('auth.forgot.title')}
            />
          )}
          <FormField
            error={fieldError(form.formState.errors.email)}
            id="forgot-email"
            label={t('auth.fields.email')}
          >
            <Input
              autoComplete="email"
              placeholder={t('auth.fields.emailPlaceholder')}
              type="email"
              {...form.register('email')}
            />
          </FormField>
          <SubmitButton pending={submit.isPending}>{t('auth.forgot.submit')}</SubmitButton>
        </form>
      )}
    </AuthCardLayout>
  )
}
