import { useRouter } from '@tanstack/react-router'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useT } from '@/shared/i18n/useT'
import { IconButton } from '@/shared/ui/IconButton'

/** Back and forward through the screens visited in this window. */
export const HistoryButtons = () => {
  const t = useT()
  const router = useRouter()

  return (
    <div className="flex items-center gap-2">
      <IconButton
        icon={ChevronLeft}
        label={t('shell.back')}
        onClick={() => router.history.back()}
      />
      <IconButton
        icon={ChevronRight}
        label={t('shell.forward')}
        onClick={() => router.history.forward()}
      />
    </div>
  )
}
