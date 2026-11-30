import { zodResolver } from '@hookform/resolvers/zod'
import { PasswordInput } from '@bitrate/ui-react'
import { useMutation } from '@tanstack/react-query'
import { useLocation } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { resetPassword } from '@/entities/session/api/resetPassword'
import { passwordField } from '@/features/auth/model/credentialSchemas'
import { useFieldError } from '@/features/auth/model/useFieldError'
import { AuthFailure } from '@/features/auth/ui/AuthFailure'
import { useT } from '@/shared/i18n/useT'
import { FormAlert } from '@/shared/ui/FormAlert'
import { FormField } from '@/shared/ui/FormField'
import { SubmitButton } from '@/shared/ui/SubmitButton'
import { AuthCardLayout } from '@/widgets/auth-layout/AuthCardLayout'

const resetSchema = z.object({ password: passwordField })

/** A new password with the token from the reset email (`?token=`); an old link says so. */
export const ResetPasswordScreen = () => {
  const t = useT()
  const fieldError = useFieldError()
  const token = useLocation({ select: (l) => new URLSearchParams(l.searchStr).get('token') })
  const form = useForm({ resolver: zodResolver(resetSchema), defaultValues: { password: '' } })
  const submit = useMutation({
    mutationFn: ({ password }: z.infer<typeof resetSchema>) =>
      resetPassword({ token: token ?? '', password }),
    meta: { silent: true },
  })

  if (!token) {
    return (
      <AuthCardLayout subtitle={t('auth.reset.subtitle')} title={t('auth.reset.title')}>
        <FormAlert
          description={t('auth.reset.invalidDescription')}
          title={t('auth.reset.invalidTitle')}
        />
      </AuthCardLayout>
    )
  }

  return (
    <AuthCardLayout subtitle={t('auth.reset.subtitle')} title={t('auth.reset.title')}>
      {submit.isSuccess ? (
        <FormAlert
          description={t('auth.reset.doneDescription')}
          title={t('auth.reset.doneTitle')}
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
              rejectedDescription={t('auth.reset.invalidDescription')}
              rejectedTitle={t('auth.reset.invalidTitle')}
            />
          )}
          <FormField
            error={fieldError(form.formState.errors.password)}
            id="reset-password"
            label={t('auth.fields.newPassword')}
          >
            <PasswordInput autoComplete="new-password" {...form.register('password')} />
          </FormField>
          <SubmitButton pending={submit.isPending}>{t('auth.reset.submit')}</SubmitButton>
        </form>
      )}
    </AuthCardLayout>
  )
}
