import { Button } from '@/components/ui/button'
import { useI18n } from '@/hooks/use-i18n'
import { useUpdateStore } from '@/lib/updates/update-store'

/** The next step of the update: download it, install it, or retry what failed. */
export function UpdateAction() {
  const { t } = useI18n()
  const { status, download, install } = useUpdateStore()

  const step = {
    available: { label: t('updates.update'), run: download },
    'download-failed': { label: t('common.tryAgain'), run: download },
    ready: { label: t('updates.install'), run: install },
    'install-failed': { label: t('common.tryAgain'), run: install },
    idle: null,
    checking: null,
    'up-to-date': null,
    'check-failed': null,
    downloading: null,
    installing: null,
  }[status]

  return step ? <Button label={step.label} onPress={() => void step.run()} /> : null
}
