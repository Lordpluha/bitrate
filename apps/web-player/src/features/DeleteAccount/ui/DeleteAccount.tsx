'use client'

import { Button } from '@bitrate/ui-react'
import { DeleteAccountForm } from '@features/DeleteAccount/ui/DeleteAccountForm'
import { useI18n } from '@shared/i18n'
import { useState } from 'react'

/** The settings row that deletes the account, and the confirmation it opens in place. */
export const DeleteAccount = () => {
  const { t } = useI18n()
  const [isConfirming, setIsConfirming] = useState(false)

  if (isConfirming) {
    return <DeleteAccountForm onCancel={() => setIsConfirming(false)} />
  }

  return (
    <div className="flex items-center justify-between gap-4">
      <p className="text-sm font-semibold text-foreground">
        {t('settings.deleteAccount.action')}
      </p>
      <Button
        className="px-4 text-sm font-medium"
        onClick={() => setIsConfirming(true)}
        size="sm"
        variant="outline"
      >
        {t('settings.deleteAccount.open')}
      </Button>
    </div>
  )
}
