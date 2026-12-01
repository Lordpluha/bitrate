import { cn } from '@bitrate/ui-react'
import { useSessionUser } from '@/entities/session/model/useSessionUser'
import { useT } from '@/shared/i18n/useT'
import { SettingRow } from './SettingRow'
import { SettingsCard } from './SettingsCard'

/** `Account`: the sign-in email and whether it is verified. */
export const AccountCard = () => {
  const t = useT()
  const user = useSessionUser()
  if (!user) return null
  const verified = Boolean(user.emailVerifiedAt)

  return (
    <SettingsCard title={t('settings.account.title')}>
      <SettingRow
        control={
          <span
            className={cn(
              'rounded-full px-2 py-0.5 font-semibold text-[11px]',
              verified ? 'bg-muted text-foreground' : 'bg-error-surface text-destructive',
            )}
          >
            {verified ? t('settings.account.verified') : t('settings.account.unverified')}
          </span>
        }
        description={user.email}
        id="email"
        label={t('settings.account.email')}
      />
    </SettingsCard>
  )
}
