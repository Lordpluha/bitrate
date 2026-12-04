import { Button } from '@bitrate/ui-react'
import { ROUTES } from '@shared/routes'
import { Play } from 'lucide-react'
import Link from 'next/link'
import { useI18n } from '@/shared/i18n'

/** The way from a public catalogue page into the player: sign-up, since playback needs it. */
export const ListenCta = () => {
  const { t } = useI18n()

  return (
    <Button
      asChild
      className="h-11 gap-2 self-start px-6 font-semibold"
      variant="primary"
    >
      <Link href={ROUTES.auth.registration}>
        <Play aria-hidden="true" fill="currentColor" size={16} />
        {t('publicCatalog.listenFree')}
      </Link>
    </Button>
  )
}
