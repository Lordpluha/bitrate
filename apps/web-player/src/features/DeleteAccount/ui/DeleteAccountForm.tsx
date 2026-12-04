'use client'

import { Button, PasswordInput } from '@bitrate/ui-react'
import { useDeleteAccount } from '@features/DeleteAccount/api/useDeleteAccount'
import { zodResolver } from '@hookform/resolvers/zod'
import { getApiErrorStatus } from '@shared/api/errors'
import { useI18n } from '@shared/i18n'
import { useId } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

const deleteAccountSchema = z.object({ confirmation: z.string().min(1) })

type DeleteAccountFormProps = {
  onCancel: () => void
}

/** The confirmation of an account deletion: what happens, and a password or username to prove it. */
export const DeleteAccountForm = ({ onCancel }: DeleteAccountFormProps) => {
  const { t } = useI18n()
  const id = useId()
  const { formState, handleSubmit, register } = useForm({
    defaultValues: { confirmation: '' },
    mode: 'onChange',
    resolver: zodResolver(deleteAccountSchema),
  })
  const deleteAccount = useDeleteAccount()
  const isRefused = getApiErrorStatus(deleteAccount.error) === 400

  return (
    <form
      aria-busy={deleteAccount.isPending}
      className="flex flex-col gap-3"
      onSubmit={handleSubmit(({ confirmation }) =>
        deleteAccount.mutate(confirmation),
      )}
    >
      <p className="text-sm font-semibold text-foreground">
        {t('settings.deleteAccount.title')}
      </p>
      <p className="text-sm text-muted-foreground">
        {t('settings.deleteAccount.consequence')}
      </p>
      <label className="text-sm font-medium text-foreground" htmlFor={id}>
        {t('settings.deleteAccount.confirm')}
      </label>
      <PasswordInput
        aria-describedby={deleteAccount.error ? `${id}-error` : undefined}
        aria-invalid={isRefused}
        autoComplete="current-password"
        autoFocus
        hideLabel={t('auth.password.hide')}
        id={id}
        showLabel={t('auth.password.show')}
        {...register('confirmation')}
      />
      {deleteAccount.error ? (
        <p className="text-sm text-destructive" id={`${id}-error`} role="alert">
          {t(
            isRefused
              ? 'settings.deleteAccount.refused'
              : 'settings.deleteAccount.failed',
          )}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2.5">
        <Button
          disabled={!formState.isValid || deleteAccount.isPending}
          type="submit"
          variant="destructive"
        >
          {t(
            deleteAccount.isPending
              ? 'settings.deleteAccount.deleting'
              : 'settings.deleteAccount.action',
          )}
        </Button>
        <Button
          disabled={deleteAccount.isPending}
          onClick={onCancel}
          type="button"
          variant="outline"
        >
          {t('common.cancel')}
        </Button>
      </div>
    </form>
  )
}
