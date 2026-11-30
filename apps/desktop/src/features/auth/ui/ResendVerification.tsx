import { Button, Input } from '@bitrate/ui-react'
import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { resendVerificationEmail } from '@/entities/session/api/resendVerificationEmail'
import { useT } from '@/shared/i18n/useT'
import { FormField } from '@/shared/ui/FormField'

export type ResendVerificationProps = {
  /** The address sign-up just used, when the screen was opened from it. */
  initialEmail: string
}

/** The address to confirm and a button that sends the verification email again. */
export const ResendVerification = ({ initialEmail }: ResendVerificationProps) => {
  const t = useT()
  const [email, setEmail] = useState(initialEmail)
  const resend = useMutation({ mutationFn: resendVerificationEmail })

  return (
    <div className="flex flex-col gap-3">
      <FormField id="verify-email-address" label={t('auth.fields.email')}>
        <Input
          autoComplete="email"
          onChange={(event) => setEmail(event.target.value)}
          placeholder={t('auth.fields.emailPlaceholder')}
          type="email"
          value={email}
        />
      </FormField>
      <Button
        className="h-9 w-full"
        disabled={!email.includes('@') || resend.isPending}
        onClick={() => resend.mutate(email)}
        variant="secondary"
      >
        {t('auth.verify.resend')}
      </Button>
      {resend.isSuccess && (
        <p className="text-success text-xs" role="status">
          {t('auth.verify.resent')}
        </p>
      )}
    </div>
  )
}
