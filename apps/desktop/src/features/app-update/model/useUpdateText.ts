import { useT } from '@/shared/i18n/useT'
import { useUpdateStore } from './useUpdateStore'

/** What is happening with the update, in the interface language; `null` when nothing is. */
export const useUpdateText = (): string | null => {
  const t = useT()
  const status = useUpdateStore((state) => state.status)
  const progress = useUpdateStore((state) => state.progress)

  switch (status) {
    case 'idle':
      return null
    case 'checking':
      return t('updates.about.checking')
    case 'up-to-date':
      return t('updates.about.upToDate')
    case 'check-failed':
      return t('updates.about.checkFailed')
    case 'available':
      return t('updates.status.available')
    case 'downloading':
      return progress === null
        ? t('updates.status.downloading')
        : t('updates.status.downloadingPercent', { percent: progress })
    case 'download-failed':
      return t('updates.status.downloadFailed')
    case 'ready':
      return t('updates.status.ready')
    case 'installing':
      return t('updates.status.installing')
    case 'install-failed':
      return t('updates.status.installFailed')
  }
}
