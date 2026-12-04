import { useI18n } from '@/hooks/use-i18n'
import { useUpdateStore } from '@/lib/updates/update-store'

/** What is happening with the update; `null` when nothing is. */
export function useUpdateText(): string | null {
  const { t } = useI18n()
  const status = useUpdateStore((state) => state.status)
  const progress = useUpdateStore((state) => state.progress)

  switch (status) {
    case 'idle':
      return null
    case 'checking':
      return t('updates.checking')
    case 'up-to-date':
      return t('updates.upToDate')
    case 'check-failed':
      return t('updates.checkFailed')
    case 'available':
      return t('updates.available')
    case 'downloading':
      return progress === null ? t('updates.downloading') : t('updates.downloadingPercent', { percent: progress })
    case 'download-failed':
      return t('updates.downloadFailed')
    case 'ready':
      return t('updates.ready')
    case 'installing':
      return t('updates.installing')
    case 'install-failed':
      return t('updates.installFailed')
  }
}
