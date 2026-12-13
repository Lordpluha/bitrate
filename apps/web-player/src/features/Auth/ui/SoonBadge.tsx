import { useI18n } from '@shared/i18n'

/** Marks a sign-in provider that is not built yet. */
export const SoonBadge = () => {
  const { t } = useI18n()

  return (
    <span className="rounded-full bg-secondary px-2 py-0.5 text-xs leading-4 font-semibold text-secondary-foreground">
      {t('auth.oauth.soon')}
    </span>
  )
}
