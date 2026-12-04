import bitrateMark from '@/assets/brand/bitrate-mark.png'
import { ROUTES } from '@/shared/config/routes'
import { useT } from '@/shared/i18n/useT'
import { AppLink } from '@/shared/ui/AppLink'

/** The mark and wordmark, linking home. */
export const Brand = () => {
  const t = useT()

  return (
    <AppLink className="flex items-center gap-2.5 rounded-md" href={ROUTES.home}>
      <img alt="" className="size-8 object-contain" src={bitrateMark} />
      <span className="font-bold text-[19px] text-foreground">{t('common.appName')}</span>
    </AppLink>
  )
}
