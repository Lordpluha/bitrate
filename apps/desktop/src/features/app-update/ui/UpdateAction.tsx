import { Button } from '@bitrate/ui-react'
import { useT } from '@/shared/i18n/useT'
import { useUpdateStore } from '../model/useUpdateStore'

/** The next step of the update: download it, restart into it, or retry what failed. */
export const UpdateAction = () => {
  const t = useT()
  const status = useUpdateStore((state) => state.status)
  const download = useUpdateStore((state) => state.download)
  const install = useUpdateStore((state) => state.install)

  const step = {
    available: { label: t('updates.update'), run: download },
    'download-failed': { label: t('common.retry'), run: download },
    ready: { label: t('updates.restart'), run: install },
    'install-failed': { label: t('common.retry'), run: install },
    idle: null,
    checking: null,
    'up-to-date': null,
    'check-failed': null,
    downloading: null,
    installing: null,
  }[status]

  return step ? (
    <Button onClick={() => void step.run()} size="sm" variant="primary">
      {step.label}
    </Button>
  ) : null
}
